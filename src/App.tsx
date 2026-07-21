import React, { useState, useEffect } from 'react';
import { AttendanceRecord, VerificationReason, VerificationStatus } from './types';
import { INITIAL_SAMPLE_DATA } from './data/sampleData';
import { Header } from './components/Header';
import { VerificationPanel } from './components/VerificationPanel';
import { AttendanceTable } from './components/AttendanceTable';
import { DepartmentStats } from './components/DepartmentStats';
import { MonthlyReportView } from './components/MonthlyReportView';
import { JustifyModal } from './components/JustifyModal';
import { ImportExportModal } from './components/ImportExportModal';
import { NewRecordModal } from './components/NewRecordModal';
import { GoogleSheetsSyncModal } from './components/GoogleSheetsSyncModal';
import { exportDetailedRecordsToExcel, exportMonthlySummaryToExcel } from './utils/excelExport';
import { exportDetailedPDF, exportMonthlyReportPDF } from './utils/pdfExport';
import { calculateEmployeeMonthlySummary, calculateDepartmentStats } from './utils/dataParser';

const STORAGE_KEY = 'asistencia_llegadas_tarde_v2';

export default function App() {
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading saved attendance state:', e);
    }
    return INITIAL_SAMPLE_DATA;
  });

  const [currentTab, setCurrentTab] = useState<'verificacion' | 'planilla' | 'estadisticas' | 'reporte'>('verificacion');
  const [selectedEmpresa, setSelectedEmpresa] = useState<string>('TODAS');
  
  // Modals state
  const [justifyingRecord, setJustifyingRecord] = useState<AttendanceRecord | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState<boolean>(false);
  const [isNewRecordModalOpen, setIsNewRecordModalOpen] = useState<boolean>(false);

  // Save to LocalStorage whenever records change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch (e) {
      console.error('Error saving attendance records:', e);
    }
  }, [records]);

  // Unique companies list for dropdowns
  const empresas = Array.from(new Set(records.map(r => r.empresa))).filter(Boolean);

  // Handlers
  const handleSaveJustification = (
    id: string,
    status: VerificationStatus,
    reason: VerificationReason,
    notes: string,
    descuentaBono: boolean,
    evaluadoPor: string
  ) => {
    setRecords(prev => prev.map(rec => {
      if (rec.id === id) {
        return {
          ...rec,
          estadoVerificacion: status,
          motivoVerificacion: reason,
          observaciones: notes,
          descuentaBono,
          evaluadoPor,
          fechaEvaluacion: new Date().toLocaleString('es-AR')
        };
      }
      return rec;
    }));
  };

  const handleBatchJustify = (
    ids: string[],
    reason: VerificationReason,
    notes: string,
    discountsBonus: boolean
  ) => {
    setRecords(prev => prev.map(rec => {
      if (ids.includes(rec.id)) {
        return {
          ...rec,
          estadoVerificacion: 'Ajustado / Excepción',
          motivoVerificacion: reason,
          observaciones: notes,
          descuentaBono: discountsBonus,
          evaluadoPor: 'Encargada de Asistencia (Lote)',
          fechaEvaluacion: new Date().toLocaleString('es-AR')
        };
      }
      return rec;
    }));
  };

  const handleQuickApprove = (id: string) => {
    setRecords(prev => prev.map(rec => {
      if (rec.id === id) {
        return {
          ...rec,
          estadoVerificacion: 'Verificado (Correcto)',
          motivoVerificacion: 'Fichaje FaceID Válido',
          descuentaBono: false,
          observaciones: 'Aprobado por encargada sin sanción',
          fechaEvaluacion: new Date().toLocaleString('es-AR')
        };
      }
      return rec;
    }));
  };

  const handleQuickSancionar = (id: string) => {
    setRecords(prev => prev.map(rec => {
      if (rec.id === id) {
        return {
          ...rec,
          estadoVerificacion: 'Inconsistencia / Rechazado',
          motivoVerificacion: 'Inconsistencia en Registro',
          descuentaBono: true,
          observaciones: 'Sancionado: Aplica descuento de bono',
          fechaEvaluacion: new Date().toLocaleString('es-AR')
        };
      }
      return rec;
    }));
  };

  const handleDeleteRecord = (id: string) => {
    if (window.confirm('¿Está seguro de eliminar este registro de asistencia?')) {
      setRecords(prev => prev.filter(r => r.id !== id));
    }
  };

  const handleToggleMostrar = (id: string) => {
    setRecords(prev => prev.map(r => {
      if (r.id === id) {
        const nextVal = r.mostrar === 'SI' || r.mostrar === true ? 'NO' : 'SI';
        return { ...r, mostrar: nextVal };
      }
      return r;
    }));
  };

  const handleImportData = (newRecords: AttendanceRecord[], replaceExisting: boolean) => {
    if (replaceExisting) {
      setRecords(newRecords);
    } else {
      setRecords(prev => [...newRecords, ...prev]);
    }
  };

  const handleResetData = () => {
    if (window.confirm('¿Desea restablecer todos los datos a la planilla inicial enviada por el sistema?')) {
      setRecords(INITIAL_SAMPLE_DATA);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const handleAddSingleRecord = (newRec: AttendanceRecord) => {
    setRecords(prev => [newRec, ...prev]);
  };

  // Export handlers
  const handleExportExcelCurrent = () => {
    const filtered = selectedEmpresa === 'TODAS'
      ? records
      : records.filter(r => r.empresa === selectedEmpresa);

    if (currentTab === 'reporte') {
      const empSummaries = calculateEmployeeMonthlySummary(filtered);
      const deptStats = calculateDepartmentStats(filtered);
      exportMonthlySummaryToExcel(empSummaries, deptStats);
    } else {
      exportDetailedRecordsToExcel(filtered);
    }
  };

  const handleExportPDFCurrent = () => {
    const filtered = selectedEmpresa === 'TODAS'
      ? records
      : records.filter(r => r.empresa === selectedEmpresa);

    if (currentTab === 'reporte') {
      const empSummaries = calculateEmployeeMonthlySummary(filtered);
      const deptStats = calculateDepartmentStats(filtered);
      exportMonthlyReportPDF(empSummaries, deptStats);
    } else {
      exportDetailedPDF(filtered, selectedEmpresa);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* Top Application Navigation & Stats Bar */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        records={records}
        onOpenImportModal={() => setIsImportModalOpen(true)}
        onOpenGoogleSheetsModal={() => setIsGoogleSheetsModalOpen(true)}
        onOpenNewRecordModal={() => setIsNewRecordModalOpen(true)}
        onResetData={handleResetData}
        onExportExcel={handleExportExcelCurrent}
        onExportPDF={handleExportPDFCurrent}
        selectedEmpresa={selectedEmpresa}
        setSelectedEmpresa={setSelectedEmpresa}
        empresas={empresas}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentTab === 'verificacion' && (
          <VerificationPanel
            records={records}
            onOpenJustifyModal={(rec) => setJustifyingRecord(rec)}
            onBatchJustify={handleBatchJustify}
            onQuickApprove={handleQuickApprove}
            onQuickSancionar={handleQuickSancionar}
            selectedEmpresa={selectedEmpresa}
          />
        )}

        {currentTab === 'planilla' && (
          <AttendanceTable
            records={records}
            onOpenJustifyModal={(rec) => setJustifyingRecord(rec)}
            onDeleteRecord={handleDeleteRecord}
            onToggleMostrar={handleToggleMostrar}
            selectedEmpresa={selectedEmpresa}
          />
        )}

        {currentTab === 'estadisticas' && (
          <DepartmentStats
            records={records}
            selectedEmpresa={selectedEmpresa}
          />
        )}

        {currentTab === 'reporte' && (
          <MonthlyReportView
            records={records}
            selectedEmpresa={selectedEmpresa}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 text-xs py-4 px-4 text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Sistema de Control de Asistencia y Justificación de Tardanzas © 2026
          </span>
          <span className="text-slate-500 text-[11px]">
            Unión Patagónica SRL & CBS SRL — Módulo de Gestión Administrativa
          </span>
        </div>
      </footer>

      {/* Modals */}
      {justifyingRecord && (
        <JustifyModal
          record={justifyingRecord}
          onClose={() => setJustifyingRecord(null)}
          onSave={handleSaveJustification}
        />
      )}

      {isImportModalOpen && (
        <ImportExportModal
          onClose={() => setIsImportModalOpen(false)}
          onImportData={handleImportData}
          onResetToSampleData={handleResetData}
        />
      )}

      {isNewRecordModalOpen && (
        <NewRecordModal
          onClose={() => setIsNewRecordModalOpen(false)}
          onAddRecord={handleAddSingleRecord}
          empresas={empresas.length > 0 ? empresas : ['UNION PATAGONICA SRL', 'CBS SRL']}
        />
      )}

      <GoogleSheetsSyncModal
        isOpen={isGoogleSheetsModalOpen}
        onClose={() => setIsGoogleSheetsModalOpen(false)}
        currentRecords={records}
        onImportData={handleImportData}
      />

    </div>
  );
}
