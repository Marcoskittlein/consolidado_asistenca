import { AttendanceRecord, DepartmentStatsData, EmployeeMonthlySummary, VerificationStatus } from '../types';
import { parseDemoraToMinutes } from '../data/sampleData';

export function parseRawTextToRecords(rawText: string): AttendanceRecord[] {
  const lines = rawText.trim().split('\n');
  if (lines.length === 0) return [];

  const records: AttendanceRecord[] = [];
  
  // Detect delimiter (\t or , or ;)
  const sampleLine = lines[0];
  let delimiter = '\t';
  if (sampleLine.includes('\t')) {
    delimiter = '\t';
  } else if (sampleLine.includes(';')) {
    delimiter = ';';
  } else if (sampleLine.includes(',')) {
    delimiter = ',';
  }

  const startIndex = (lines[0].toLowerCase().includes('fecha') || lines[0].toLowerCase().includes('empresa')) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const parts = line.split(delimiter).map(p => p.trim());
    if (parts.length < 5) continue;

    const fecha = parts[0] || new Date().toLocaleString('es-AR');
    const empresa = parts[1] || 'GENERAL';
    const legajo = parts[2] || `${1000 + i}`;
    const nombre = parts[3] || 'EMPLEADO SIN NOMBRE';
    const objetivo = parts[4] || 'OBJETIVO NO ESPECIFICADO';
    const dimension = parts[5] || '000000';
    const simbolo = parts[6] || 'D';
    const horaInicioProgramada = parts[7] || '07:00';
    const rangoCompleto = parts[8] || '07:00 a 19:00';
    const horaInicioRango = parts[9] || '07:00';
    const demora = parts[10] || '0:00';
    const condicionBonoStr = parts[11] || (demora !== '0:00' ? 'Llegada Tarde' : 'A tiempo');
    const condicionBono = condicionBonoStr.toLowerCase().includes('tarde') ? 'Llegada Tarde' : 'A tiempo';
    const mostrar = parts[12] || 'SI';

    const demoraMins = parseDemoraToMinutes(demora);
    const isLate = condicionBono === 'Llegada Tarde';

    records.push({
      id: `imported-${Date.now()}-${i}`,
      fecha,
      empresa,
      legajo,
      nombre,
      objetivo,
      dimension,
      simbolo,
      horaInicioProgramada,
      rangoCompleto,
      horaInicioRango,
      demora,
      demoraMinutos: demoraMins,
      condicionBono,
      mostrar,
      estadoVerificacion: isLate ? 'Pendiente' : 'Verificado (Correcto)',
      descuentaBono: isLate
    });
  }

  return records;
}

export function calculateDepartmentStats(records: AttendanceRecord[]): DepartmentStatsData[] {
  const map = new Map<string, {
    dimension: string;
    objetivoName: string;
    empresa: string;
    total: number;
    aTiempo: number;
    llegadaTarde: number;
    justificados: number;
    demoraMinutos: number;
  }>();

  records.forEach(rec => {
    const key = `${rec.dimension}-${rec.objetivo}`;
    if (!map.has(key)) {
      map.set(key, {
        dimension: rec.dimension,
        objetivoName: rec.objetivo,
        empresa: rec.empresa,
        total: 0,
        aTiempo: 0,
        llegadaTarde: 0,
        justificados: 0,
        demoraMinutos: 0
      });
    }

    const item = map.get(key)!;
    item.total += 1;
    if (rec.condicionBono === 'A tiempo') {
      item.aTiempo += 1;
    } else {
      item.llegadaTarde += 1;
      item.demoraMinutos += rec.demoraMinutos;
      if (!rec.descuentaBono) {
        item.justificados += 1;
      }
    }
  });

  const result: DepartmentStatsData[] = [];
  map.forEach((item) => {
    const porcentajePuntualidad = item.total > 0 ? Math.round(((item.aTiempo + item.justificados) / item.total) * 100) : 100;
    const promedioDemoraMinutos = item.llegadaTarde > 0 ? Math.round(item.demoraMinutos / item.llegadaTarde) : 0;

    result.push({
      dimension: item.dimension,
      objetivoName: item.objetivoName,
      empresa: item.empresa,
      totalRegistros: item.total,
      aTiempoCount: item.aTiempo,
      llegadaTardeCount: item.llegadaTarde,
      justificadosCount: item.justificados,
      totalDemoraMinutos: item.demoraMinutos,
      promedioDemoraMinutos,
      porcentajePuntualidad
    });
  });

  return result.sort((a, b) => b.llegadaTardeCount - a.llegadaTardeCount);
}

export function calculateEmployeeMonthlySummary(records: AttendanceRecord[]): EmployeeMonthlySummary[] {
  const map = new Map<string, {
    legajo: string;
    nombre: string;
    empresa: string;
    totalTurnos: number;
    aTiempo: number;
    llegadasTarde: number;
    justificadas: number;
    noJustificadas: number;
    totalDemoraMinutos: number;
    objetivos: Set<string>;
  }>();

  records.forEach(rec => {
    const key = rec.legajo;
    if (!map.has(key)) {
      map.set(key, {
        legajo: rec.legajo,
        nombre: rec.nombre,
        empresa: rec.empresa,
        totalTurnos: 0,
        aTiempo: 0,
        llegadasTarde: 0,
        justificadas: 0,
        noJustificadas: 0,
        totalDemoraMinutos: 0,
        objetivos: new Set<string>()
      });
    }

    const emp = map.get(key)!;
    emp.totalTurnos += 1;
    emp.objetivos.add(rec.objetivo);

    if (rec.condicionBono === 'A tiempo') {
      emp.aTiempo += 1;
    } else {
      emp.llegadasTarde += 1;
      emp.totalDemoraMinutos += rec.demoraMinutos;

      if (!rec.descuentaBono) {
        emp.justificadas += 1;
      } else {
        emp.noJustificadas += 1;
      }
    }
  });

  const result: EmployeeMonthlySummary[] = [];
  map.forEach((emp) => {
    // Employee maintains bonus if they have 0 unapproved/unjustified late arrivals or if none incur bonus penalty
    const mantieneBono = emp.noJustificadas === 0;

    result.push({
      legajo: emp.legajo,
      nombre: emp.nombre,
      empresa: emp.empresa,
      totalTurnos: emp.totalTurnos,
      aTiempoCount: emp.aTiempo,
      llegadasTardeCount: emp.llegadasTarde,
      justificadasCount: emp.justificadas,
      noJustificadasCount: emp.noJustificadas,
      totalDemoraMinutos: emp.totalDemoraMinutos,
      mantieneBono,
      objetivosPrincipales: Array.from(emp.objetivos)
    });
  });

  return result.sort((a, b) => b.llegadasTardeCount - a.llegadasTardeCount);
}

export function formatMinutesToHHMM(totalMins: number): string {
  if (totalMins <= 0) return '00:00 hs';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m} min`;
  return `${h}h ${m < 10 ? '0' : ''}${m}m`;
}
