import * as XLSX from 'xlsx';
import { AttendanceRecord, EmployeeMonthlySummary, DepartmentStatsData } from '../types';
import { formatMinutesToHHMM } from './dataParser';

export function exportDetailedRecordsToExcel(records: AttendanceRecord[], fileName = 'Control_Llegadas_Tarde.xlsx') {
  const data = records.map(r => ({
    'FECHA': r.fecha,
    'EMPRESA': r.empresa,
    'LEGAJO': r.legajo,
    'NOMBRE': r.nombre,
    'OBJETIVO': r.objetivo,
    'DIMENSION': r.dimension,
    'SIMBOLO': r.simbolo,
    'HORA_INICIO_PROGRAMADA': r.horaInicioProgramada,
    'RANGO_COMPLETO': r.rangoCompleto,
    'Hora Inicio Rango': r.horaInicioRango,
    'Demora': r.demora,
    'Condición Bono': r.condicionBono,
    'Estado Verificación': r.estadoVerificacion,
    'Motivo Verificación': r.motivoVerificacion || 'N/A',
    'Descuenta Bono': r.descuentaBono ? 'SÍ' : 'NO',
    'Observaciones Superv.': r.observaciones || '',
    'Mostrar': r.mostrar
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Asistencia Detallada');

  // Auto-fit column widths
  const colWidths = Object.keys(data[0] || {}).map(key => ({
    wch: Math.max(key.length + 3, 15)
  }));
  worksheet['!cols'] = colWidths;

  XLSX.writeFile(workbook, fileName);
}

export function exportMonthlySummaryToExcel(
  summaries: EmployeeMonthlySummary[],
  deptStats: DepartmentStatsData[],
  fileName = 'Reporte_Mensual_Consolidado_Asistencia.xlsx'
) {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Resumen por Empleado
  const empData = summaries.map(s => ({
    'LEGAJO': s.legajo,
    'NOMBRE': s.nombre,
    'EMPRESA': s.empresa,
    'TOTAL TURNOS': s.totalTurnos,
    'A TIEMPO': s.aTiempoCount,
    'LLEGADAS TARDE': s.llegadasTardeCount,
    'JUSTIFICADAS': s.justificadasCount,
    'NO JUSTIFICADAS': s.noJustificadasCount,
    'DEMORA ACUMULADA': formatMinutesToHHMM(s.totalDemoraMinutos),
    'CONDICIÓN BONO': s.mantieneBono ? 'COBRA BONO (OK)' : 'PERDIÓ BONO (Sancionado)',
    'OBJETIVOS': s.objetivosPrincipales.join('; ')
  }));

  const sheet1 = XLSX.utils.json_to_sheet(empData);
  XLSX.utils.book_append_sheet(workbook, sheet1, 'Resumen por Empleado');

  // Sheet 2: Resumen por Departamento / Objetivo
  const deptData = deptStats.map(d => ({
    'DIMENSIÓN': d.dimension,
    'OBJETIVO / CENTRO': d.objetivoName,
    'EMPRESA': d.empresa,
    'TOTAL REGISTROS': d.totalRegistros,
    'A TIEMPO': d.aTiempoCount,
    'LLEGADAS TARDE': d.llegadaTardeCount,
    'JUSTIFICADAS': d.justificadosCount,
    'DEMORA TOTAL (MIN)': d.totalDemoraMinutos,
    'PROMEDIO DEMORA (MIN)': d.promedioDemoraMinutos,
    '% PUNTUALIDAD': `${d.porcentajePuntualidad}%`
  }));

  const sheet2 = XLSX.utils.json_to_sheet(deptData);
  XLSX.utils.book_append_sheet(workbook, sheet2, 'Estadísticas Objetivos');

  XLSX.writeFile(workbook, fileName);
}
