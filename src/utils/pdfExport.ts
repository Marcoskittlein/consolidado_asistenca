import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AttendanceRecord, EmployeeMonthlySummary, DepartmentStatsData } from '../types';
import { formatMinutesToHHMM } from './dataParser';

export function exportDetailedPDF(records: AttendanceRecord[], companyFilter = 'Todas las Empresas') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Title header
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text('REPORTE DE CONTROL DE ASISTENCIA Y LLEGADAS TARDE', 14, 15);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Filtro Empresa: ${companyFilter} | Fecha de generación: ${new Date().toLocaleDateString('es-AR')}`, 14, 22);

  // Summary Metrics
  const total = records.length;
  const late = records.filter(r => r.condicionBono === 'Llegada Tarde').length;
  const justified = records.filter(r => r.estadoVerificacion === 'Ajustado / Excepción' || r.estadoVerificacion === 'Verificado (Correcto)').length;
  const totalMins = records.reduce((acc, r) => acc + r.demoraMinutos, 0);

  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Total Fichajes: ${total}   |   Llegadas Tarde: ${late}   |   Verificadas/Ajustadas: ${justified}   |   Demora Total: ${formatMinutesToHHMM(totalMins)}`, 14, 28);

  const tableData = records.map(r => [
    r.fecha.split(' ')[0] || r.fecha,
    r.empresa.replace(' SRL', ''),
    r.legajo,
    r.nombre,
    r.objetivo,
    r.simbolo,
    r.horaInicioProgramada,
    r.demora,
    r.condicionBono,
    r.estadoVerificacion,
    r.motivoVerificacion || '-'
  ]);

  autoTable(doc, {
    startY: 32,
    head: [['Fecha', 'Empresa', 'Legajo', 'Empleado', 'Objetivo / Centro', 'Turno', 'Prog.', 'Demora', 'Condición', 'Estado', 'Motivo']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 1.5,
    },
    headStyles: {
      fillColor: [30, 58, 138], // Indigo-900
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        if (data.cell.raw === 'Llegada Tarde') {
          data.cell.styles.textColor = [185, 28, 28]; // red
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [21, 128, 61]; // green
        }
      }
      if (data.section === 'body' && data.column.index === 9) {
        if (data.cell.raw === 'Justificado') {
          data.cell.styles.textColor = [29, 78, 216]; // blue
        } else if (data.cell.raw === 'Pendiente') {
          data.cell.styles.textColor = [194, 65, 12]; // orange
        }
      }
    }
  });

  doc.save(`Reporte_Asistencia_Detallado_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportMonthlyReportPDF(
  summaries: EmployeeMonthlySummary[],
  deptStats: DepartmentStatsData[],
  monthYear = 'JULIO 2026'
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header Banner
  doc.setFillColor(30, 58, 138); // dark blue
  doc.rect(0, 0, 210, 25, 'F');

  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('REPORTE CONSOLIDADO MENSUAL DE ASISTENCIA', 14, 12);

  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(`Período: ${monthYear} | Consolidado para Recursos Humanos y Liquidación de Bonos`, 14, 19);

  // Section 1: Summary Table by Employee
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Resumen Individual por Empleado (Legajo y Condición de Bono)', 14, 33);

  const empTable = summaries.map(s => [
    s.legajo,
    s.nombre,
    s.empresa.replace(' SRL', ''),
    s.totalTurnos.toString(),
    s.llegadasTardeCount.toString(),
    s.justificadasCount.toString(),
    formatMinutesToHHMM(s.totalDemoraMinutos),
    s.mantieneBono ? 'APLICA BONO' : 'SIN BONO'
  ]);

  autoTable(doc, {
    startY: 37,
    head: [['Legajo', 'Empleado', 'Empresa', 'Turnos', 'Tardanzas', 'Justif.', 'Demora Total', 'Condición Bono']],
    body: empTable,
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 7) {
        if (data.cell.raw === 'APLICA BONO') {
          data.cell.styles.textColor = [22, 101, 52];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [153, 27, 27];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  // Section 2: Department / Objective Breakdown
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  if (finalY < 240) {
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('2. Desempeño por Centro / Objetivo', 14, finalY);

    const deptTable = deptStats.map(d => [
      d.dimension,
      d.objetivoName,
      d.totalRegistros.toString(),
      d.llegadaTardeCount.toString(),
      d.justificadosCount.toString(),
      `${d.porcentajePuntualidad}%`
    ]);

    autoTable(doc, {
      startY: finalY + 4,
      head: [['Dimensión', 'Objetivo / Escuela / Centro', 'Total Fichajes', 'Tardanzas', 'Justificadas', '% Puntualidad']],
      body: deptTable,
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 1.5 },
      headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255] }
    });
  }

  doc.save(`Reporte_Consolidado_Mensual_${monthYear.replace(' ', '_')}.pdf`);
}
