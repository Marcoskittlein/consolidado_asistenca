import React from 'react';
import { 
  ClipboardCheck, 
  Table, 
  BarChart3, 
  FileText, 
  Download, 
  Upload, 
  RotateCcw,
  Clock,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Building2,
  UserPlus,
  FileSpreadsheet
} from 'lucide-react';
import { AttendanceRecord } from '../types';
import { formatMinutesToHHMM } from '../utils/dataParser';

interface HeaderProps {
  currentTab: 'verificacion' | 'planilla' | 'estadisticas' | 'reporte';
  setCurrentTab: (tab: 'verificacion' | 'planilla' | 'estadisticas' | 'reporte') => void;
  records: AttendanceRecord[];
  onOpenImportModal: () => void;
  onOpenGoogleSheetsModal: () => void;
  onOpenNewRecordModal: () => void;
  onResetData: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  selectedEmpresa: string;
  setSelectedEmpresa: (empresa: string) => void;
  empresas: string[];
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  records,
  onOpenImportModal,
  onOpenGoogleSheetsModal,
  onOpenNewRecordModal,
  onResetData,
  onExportExcel,
  onExportPDF,
  selectedEmpresa,
  setSelectedEmpresa,
  empresas
}) => {
  // Metrics
  const filteredRecords = selectedEmpresa === 'TODAS'
    ? records
    : records.filter(r => r.empresa === selectedEmpresa);

  const total = filteredRecords.length;
  const lateCount = filteredRecords.filter(r => r.condicionBono === 'Llegada Tarde').length;
  const pendingCount = filteredRecords.filter(r => r.condicionBono === 'Llegada Tarde' && r.estadoVerificacion === 'Pendiente').length;
  const justifiedCount = filteredRecords.filter(r => r.estadoVerificacion === 'Justificado').length;
  const totalDelayMins = filteredRecords.reduce((acc, r) => acc + r.demoraMinutos, 0);

  return (
    <header className="bg-slate-900 text-slate-100 border-b border-slate-800 sticky top-0 z-30 shadow-md">
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          
          {/* Brand & Subtitle */}
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl shadow-inner text-white flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Gestión de Asistencia & Tardanzas
                </h1>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  v2.0 Encargadas
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Auditoría de llegadas tarde, justificación de incidencias y reportes para liquidación
              </p>
            </div>
          </div>

          {/* Controls: Company Filter & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Empresa Selector */}
            <div className="flex items-center space-x-1 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedEmpresa}
                onChange={(e) => setSelectedEmpresa(e.target.value)}
                className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
              >
                <option value="TODAS" className="bg-slate-800 text-white">Todas las Empresas</option>
                {empresas.map(emp => (
                  <option key={emp} value={emp} className="bg-slate-800 text-white">{emp}</option>
                ))}
              </select>
            </div>

            <button
              onClick={onOpenNewRecordModal}
              className="inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-indigo-400" />
              <span>Nuevo Registro</span>
            </button>

            <button
              onClick={onOpenGoogleSheetsModal}
              className="inline-flex items-center space-x-1.5 bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-lg border border-emerald-500/40 transition cursor-pointer shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Google Sheets</span>
            </button>

            <button
              onClick={onOpenImportModal}
              className="inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Importar Excel / CSV</span>
            </button>

            {/* Export Dropdown buttons */}
            <button
              onClick={onExportExcel}
              className="inline-flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>

            <button
              onClick={onExportPDF}
              className="inline-flex items-center space-x-1.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition shadow-sm cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              onClick={onResetData}
              title="Restablecer datos muestra iniciales"
              className="p-1.5 text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Metric Counter Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-3 border-t border-slate-800">
          <div className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700/60">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Total Fichajes</div>
            <div className="text-lg font-bold text-slate-100 mt-0.5">{total}</div>
          </div>

          <div className="bg-amber-950/40 rounded-lg p-2.5 border border-amber-800/40">
            <div className="text-[11px] font-medium text-amber-300/90 uppercase tracking-wider flex items-center justify-between">
              <span>Llegadas Tarde</span>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-lg font-bold text-amber-400 mt-0.5">{lateCount}</div>
          </div>

          <div className="bg-purple-950/40 rounded-lg p-2.5 border border-purple-800/40">
            <div className="text-[11px] font-medium text-purple-300/90 uppercase tracking-wider flex items-center justify-between">
              <span>Pendientes Verif.</span>
              <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="text-lg font-bold text-purple-300 mt-0.5">
              {pendingCount}
              {pendingCount > 0 && <span className="text-xs font-normal text-purple-400 ml-1.5">(por auditar)</span>}
            </div>
          </div>

          <div className="bg-blue-950/40 rounded-lg p-2.5 border border-blue-800/40">
            <div className="text-[11px] font-medium text-blue-300/90 uppercase tracking-wider flex items-center justify-between">
              <span>Justificadas</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-lg font-bold text-blue-300 mt-0.5">{justifiedCount}</div>
          </div>

          <div className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700/60 col-span-2 sm:col-span-1">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Demora Acumulada</div>
            <div className="text-lg font-bold text-slate-200 mt-0.5">{formatMinutesToHHMM(totalDelayMins)}</div>
          </div>
        </div>

        {/* View Switcher Navigation Tabs */}
        <div className="flex items-center space-x-1 mt-4 border-b border-slate-800 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setCurrentTab('verificacion')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition whitespace-nowrap cursor-pointer ${
              currentTab === 'verificacion'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Control & Justificación ({pendingCount})</span>
          </button>

          <button
            onClick={() => setCurrentTab('planilla')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition whitespace-nowrap cursor-pointer ${
              currentTab === 'planilla'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Table className="w-4 h-4" />
            <span>Planilla Completa</span>
          </button>

          <button
            onClick={() => setCurrentTab('estadisticas')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition whitespace-nowrap cursor-pointer ${
              currentTab === 'estadisticas'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Estadísticas x Depto / Objetivo</span>
          </button>

          <button
            onClick={() => setCurrentTab('reporte')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition whitespace-nowrap cursor-pointer ${
              currentTab === 'reporte'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Reporte Mensual Consolidado</span>
          </button>
        </div>

      </div>
    </header>
  );
};
