import { AttendanceRecord, VerificationStatus, VerificationReason } from '../types';
import { formatMinutesToHHMM } from '../utils/dataParser';

export function calculateDelayMinutes(startTime: string, entryTime: string): number {
  if (!startTime || !entryTime) return 0;
  const parseMins = (t: string) => {
    const clean = t.replace(/hs|h|min/gi, '').trim();
    const parts = clean.split(':').map(Number);
    if (parts.length >= 2) {
      return (parts[0] || 0) * 60 + (parts[1] || 0);
    }
    return 0;
  };

  const startMins = parseMins(startTime);
  const entryMins = parseMins(entryTime);

  const diff = entryMins - startMins;
  return diff > 0 ? diff : 0;
}

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTab {
  sheetId: number;
  title: string;
}

/**
 * Extracts a Spreadsheet ID from a full Google Sheets URL or raw ID
 */
export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  return trimmed;
}

/**
 * List Google Sheets spreadsheets owned or accessible by user
 */
export async function listUserSpreadsheets(accessToken: string): Promise<DriveSpreadsheetFile[]> {
  try {
    const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=30`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || 'Error al buscar archivos en Google Drive');
    }

    const data = await res.json();
    return data.files || [];
  } catch (error) {
    console.error('Error listUserSpreadsheets:', error);
    throw error;
  }
}

/**
 * Fetch spreadsheet metadata including sheet tabs
 */
export async function getSpreadsheetDetails(accessToken: string, spreadsheetId: string): Promise<{ title: string; sheets: SheetTab[] }> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${cleanId}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'No se pudo acceder al Google Sheet. Verifique el enlace o los permisos.');
  }

  const data = await res.json();
  const sheets: SheetTab[] = (data.sheets || []).map((s: any) => ({
    sheetId: s.properties.sheetId,
    title: s.properties.title
  }));

  return {
    title: data.properties?.title || 'Google Sheet',
    sheets
  };
}

/**
 * Read raw values from a Google Sheet range
 */
export async function readSheetValues(
  accessToken: string, 
  spreadsheetId: string, 
  sheetTitle: string
): Promise<string[][]> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const range = `${encodeURIComponent(sheetTitle)}!A1:Z2000`;
  
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${range}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Error al leer las celdas de la planilla');
  }

  const data = await res.json();
  return data.values || [];
}

/**
 * Map raw Google Sheet rows into AttendanceRecord[]
 */
export function parseGoogleSheetRowsToAttendanceRecords(rows: string[][]): AttendanceRecord[] {
  if (!rows || rows.length < 2) return [];

  // Header row
  const header = rows[0].map(h => (h || '').toString().toLowerCase().trim());

  // Find column indices
  const findCol = (...names: string[]): number => {
    for (const name of names) {
      const idx = header.findIndex(h => h.includes(name.toLowerCase()));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxEmpresa = findCol('empresa');
  const idxLegajo = findCol('legajo', 'nº legajo', 'nro legajo', 'legajo_nro');
  const idxNombre = findCol('nombre', 'empleado', 'agente', 'apellido');
  const idxObjetivo = findCol('objetivo', 'centro', 'puesto', 'lugar');
  const idxDimension = findCol('dimension', 'dimensión', 'codigo', 'código');
  const idxFecha = findCol('fecha');
  const idxSimbolo = findCol('simbolo', 'símbolo', 'turno');
  const idxRango = findCol('rango', 'horario');
  const idxInicioProgramado = findCol('hora inicio', 'inicio', 'hora_inicio');
  const idxFichajeEntrada = findCol('fichaje entrada', 'entrada', 'marca', 'fichaje');
  const idxDemora = findCol('demora', 'tardanza', 'minutos');
  const idxCondicionBono = findCol('condicion', 'condición', 'bono', 'estado bono');
  const idxEstadoVerif = findCol('estado auditoria', 'auditoria', 'verificacion', 'verificación', 'estado');
  const idxMotivoVerif = findCol('motivo', 'justificacion', 'justificación');
  const idxObservaciones = findCol('observacion', 'observaciones', 'notas');

  const records: AttendanceRecord[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const getVal = (idx: number, def = ''): string => {
      if (idx !== -1 && row[idx] !== undefined && row[idx] !== null) {
        return row[idx].toString().trim();
      }
      return def;
    };

    const nombre = getVal(idxNombre);
    const legajo = getVal(idxLegajo);
    if (!nombre && !legajo) continue; // Skip empty rows

    const fecha = getVal(idxFecha) || new Date().toLocaleDateString('es-AR');
    const horaInicioProgramada = getVal(idxInicioProgramado) || '07:00';
    const horaInicioRango = getVal(idxFichajeEntrada) || horaInicioProgramada;

    // Demora
    let demora = getVal(idxDemora);
    let demoraMinutos = 0;
    if (demora) {
      if (demora.includes(':')) {
        const parts = demora.split(':').map(Number);
        demoraMinutos = (parts[0] || 0) * 60 + (parts[1] || 0);
      } else {
        demoraMinutos = parseInt(demora, 10) || 0;
        demora = formatMinutesToHHMM(demoraMinutos);
      }
    } else {
      demoraMinutos = calculateDelayMinutes(horaInicioProgramada, horaInicioRango);
      demora = formatMinutesToHHMM(demoraMinutos);
    }

    // Condición
    let condicionBono = getVal(idxCondicionBono);
    if (!condicionBono) {
      condicionBono = demoraMinutos > 0 ? 'Llegada Tarde' : 'A tiempo';
    }

    // Verification Status
    const estadoVerifRaw = getVal(idxEstadoVerif, 'Pendiente');
    let estadoVerificacion: VerificationStatus = 'Pendiente';
    if (estadoVerifRaw.toLowerCase().includes('correcto') || estadoVerifRaw.toLowerCase().includes('válido') || estadoVerifRaw.toLowerCase().includes('valido')) {
      estadoVerificacion = 'Verificado (Correcto)';
    } else if (estadoVerifRaw.toLowerCase().includes('error') || estadoVerifRaw.toLowerCase().includes('lectura')) {
      estadoVerificacion = 'Error Lectura FaceID';
    } else if (estadoVerifRaw.toLowerCase().includes('ajustado') || estadoVerifRaw.toLowerCase().includes('excepcion')) {
      estadoVerificacion = 'Ajustado / Excepción';
    } else if (estadoVerifRaw.toLowerCase().includes('inconsistencia') || estadoVerifRaw.toLowerCase().includes('rechazado')) {
      estadoVerificacion = 'Inconsistencia / Rechazado';
    }

    records.push({
      id: `gs_${i}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      empresa: getVal(idxEmpresa) || 'UNION PATAGONICA SRL',
      legajo: legajo || `${100 + i}`,
      nombre: nombre || 'Sin Nombre',
      objetivo: getVal(idxObjetivo) || 'General',
      dimension: getVal(idxDimension) || '0100000',
      fecha,
      simbolo: getVal(idxSimbolo) || 'D',
      rangoCompleto: getVal(idxRango) || `${horaInicioProgramada} a 15:00`,
      horaInicioProgramada,
      horaInicioRango,
      demora,
      demoraMinutos,
      condicionBono: condicionBono as any,
      estadoVerificacion,
      motivoVerificacion: getVal(idxMotivoVerif) as VerificationReason,
      observaciones: getVal(idxObservaciones),
      descuentaBono: condicionBono === 'Llegada Tarde' && estadoVerificacion !== 'Verificado (Correcto)' && estadoVerificacion !== 'Ajustado / Excepción',
      mostrar: 'SI'
    });
  }

  return records;
}

/**
 * Creates a brand new Google Sheet on Google Drive initialized with application headers
 */
export async function createNewGoogleSheet(accessToken: string, title: string): Promise<{ spreadsheetId: string; url: string }> {
  const body = {
    properties: {
      title: title || `Reporte de Asistencia FaceID - ${new Date().toLocaleDateString('es-AR')}`
    },
    sheets: [
      {
        properties: {
          title: 'Asistencia y FaceID',
          gridProperties: {
            frozenRowCount: 1
          }
        }
      }
    ]
  };

  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Error al crear la nueva planilla en Google Sheets');
  }

  const data = await res.json();
  const spreadsheetId = data.spreadsheetId;
  const url = data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  return { spreadsheetId, url };
}

/**
 * Write or overwrite Attendance Records into a Google Sheet
 */
export async function exportRecordsToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  records: AttendanceRecord[]
): Promise<void> {
  const cleanId = extractSpreadsheetId(spreadsheetId);

  // Define headers
  const headers = [
    'Empresa',
    'Legajo',
    'Nombre Empleado',
    'Objetivo / Centro',
    'Dimensión',
    'Fecha',
    'Turno (Símbolo)',
    'Hora Inicio Programada',
    'Hora Fichaje Entrada',
    'Demora',
    'Condición Bono',
    'Estado Auditoría FaceID',
    'Motivo Verificación',
    'Observaciones',
    'Descuenta Bono'
  ];

  const rows = records.map(r => [
    r.empresa,
    r.legajo,
    r.nombre,
    r.objetivo,
    r.dimension,
    r.fecha,
    r.simbolo,
    r.horaInicioProgramada,
    r.horaInicioRango,
    r.demora,
    r.condicionBono,
    r.estadoVerificacion,
    r.motivoVerificacion || '',
    r.observaciones || '',
    r.descuentaBono ? 'SI' : 'NO'
  ]);

  const allValues = [headers, ...rows];

  const range = `${encodeURIComponent(sheetTitle)}!A1:O${allValues.length}`;

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: allValues
      })
    }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'Error al guardar los datos en la planilla Google Sheets');
  }
}
