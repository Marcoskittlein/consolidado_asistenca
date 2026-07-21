import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  UserCheck, 
  UserX, 
  Search, 
  Award, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Building 
} from 'lucide-react';
import { AttendanceRecord } from '../types';
import { calculateEmployeeMonthlySummary, calculateDepartmentStats, formatMinutesToHHMM } from '../utils/dataParser';
import { exportMonthlySummaryToExcel } from '../utils/excelExport';
import { exportMonthlyReportPDF } from '../utils/pdfExport';

interface MonthlyReportViewProps {
  records: AttendanceRecord[];
  selectedEmpresa: string;
}

export const MonthlyReportView: React.FC<MonthlyReportViewProps> = ({ records, selectedEmpresa }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [bonusFilter, setBonusFilter] = useState<'TODOS' | 'COBRA' | 'PERDIO'>('TODOS');

  const filteredRecords = selectedEmpresa === 'TODAS'
    ? records
    : records.filter(r => r.empresa === selectedEmpresa);

  const employeeSummaries = calculateEmployeeMonthlySummary(filteredRecords);
  const deptStats = calculateDepartmentStats(filteredRecords);

  const filteredSummaries = employeeSummaries.filter(emp => {
    const matchesSearch = 
      emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.legajo.includes(searchTerm) ||
      emp.empresa.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (bonusFilter === 'COBRA') return emp.mantieneBono;
    if (bonusFilter === 'PERDIO') return !emp.mantieneBono;
    return true;
  });

  const totalEmployees = employeeSummaries.length;
  const bonusEligibleCount = employeeSummaries.filter(e => e.mantieneBono).length;
  const bonusLostCount = totalEmployees - bonusEligibleCount;
  const totalLateInReport = employeeSummaries.reduce((acc, e) => acc + e.llegadasTardeCount, 0);

  const handleExportExcel = () => {
    exportMonthlySummaryToExcel(employeeSummaries, deptStats, `Reporte_Consolidado_Asistencia_${new Date().toISOString().slice(0, 7)}.xlsx`);
  };

  const handleExportPDF = () => {
    exportMonthlyReportPDF(employeeSummaries, deptStats, 'JULIO 2026');
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner with Quick Actions */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-900/50 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Award className="w-6 h-6 text-amber-400" />
            <h2 className="text-lg font-bold text-white">
              Reporte Consolidado Mensual para Liquidación de Sueldos y Bonos
            </h2>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Resumen automatizado por empleado: contabiliza turnos trabajados, tardanzas aprobadas/justificadas y determina automáticamente el derecho al bono de presentismo.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center space-x-2 shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Excel Consolidado</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="bg-rose-700 hover:bg-rose-600 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center space-x-2 shadow-sm cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Generar Reporte PDF</span>
          </button>
        </div>
      </div>

      {/* Metric Cards for Bonus & Attendance */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Empleados</div>
          <div className="text-2xl font-black text-slate-900 mt-0.5">{totalEmployees}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">En la muestra de asistencia</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-200 bg-emerald-50/30 shadow-xs">
          <div className="text-xs font-medium text-emerald-800 uppercase tracking-wider flex items-center justify-between">
            <span>Mantienen Bono Presentismo</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-0.5">{bonusEligibleCount}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            {totalEmployees > 0 ? Math.round((bonusEligibleCount / totalEmployees) * 100) : 0}% de efectividad
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-rose-200 bg-rose-50/30 shadow-xs">
          <div className="text-xs font-medium text-rose-800 uppercase tracking-wider flex items-center justify-between">
            <span>Pierden Bono (Tardanzas sin Justif)</span>
            <UserX className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-700 mt-0.5">{bonusLostCount}</div>
          <div className="text-[11px] text-rose-700 font-medium mt-0.5">
            Aplica descuento de presentismo
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider flex items-center justify-between">
            <span>Tardanzas Registradas</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-0.5">{totalLateInReport}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">En el mes evaluado</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrar reporte por Nombre, Legajo o Empresa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setBonusFilter('TODOS')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              bonusFilter === 'TODOS' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600'
            }`}
          >
            Todos ({employeeSummaries.length})
          </button>
          <button
            onClick={() => setBonusFilter('COBRA')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              bonusFilter === 'COBRA' ? 'bg-white text-emerald-700 font-bold shadow-xs' : 'text-slate-600'
            }`}
          >
            ✅ Cobra Bono ({bonusEligibleCount})
          </button>
          <button
            onClick={() => setBonusFilter('PERDIO')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
              bonusFilter === 'PERDIO' ? 'bg-white text-rose-700 font-bold shadow-xs' : 'text-slate-600'
            }`}
          >
            ❌ Pierde Bono ({bonusLostCount})
          </button>
        </div>
      </div>

      {/* Employee Monthly Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-900 text-slate-100 font-bold text-sm flex items-center justify-between">
          <span>Resumen Consolidado Individual de Asistencia</span>
          <span className="text-xs font-normal text-slate-400">
            {filteredSummaries.length} empleados listados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100 text-slate-800 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="p-3">Legajo</th>
                <th className="p-3">Empleado</th>
                <th className="p-3">Empresa</th>
                <th className="p-3 text-center">Turnos Totales</th>
                <th className="p-3 text-center">A Tiempo</th>
                <th className="p-3 text-center">Llegadas Tarde</th>
                <th className="p-3 text-center">Justificadas</th>
                <th className="p-3 text-center">Demora Acumulada</th>
                <th className="p-3 text-center">Estado de Bono Presentismo</th>
                <th className="p-3">Centros / Objetivos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSummaries.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400">
                    No se encontraron datos que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                filteredSummaries.map((emp) => (
                  <tr key={emp.legajo} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-mono font-bold text-slate-900">#{emp.legajo}</td>
                    <td className="p-3 font-bold text-slate-900">{emp.nombre}</td>
                    <td className="p-3 text-slate-600">{emp.empresa}</td>
                    <td className="p-3 text-center font-bold text-slate-800">{emp.totalTurnos}</td>
                    <td className="p-3 text-center font-bold text-emerald-700">{emp.aTiempoCount}</td>
                    <td className="p-3 text-center font-bold">
                      {emp.llegadasTardeCount > 0 ? (
                        <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {emp.llegadasTardeCount}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>
                    <td className="p-3 text-center font-bold text-blue-700">{emp.justificadasCount}</td>
                    <td className="p-3 text-center font-medium text-slate-800">
                      {formatMinutesToHHMM(emp.totalDemoraMinutos)}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center space-x-1 ${
                        emp.mantieneBono
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}>
                        {emp.mantieneBono ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>MANTIENE BONO</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            <span>DESCONTAR BONO</span>
                          </>
                        )}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 max-w-[200px] truncate" title={emp.objetivosPrincipales.join(', ')}>
                      {emp.objetivosPrincipales.join(', ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
