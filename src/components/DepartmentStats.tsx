import React from 'react';
import { 
  Building2, 
  MapPin, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  Percent, 
  CheckCircle2, 
  ShieldCheck 
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  PieChart, 
  Pie, 
  Legend 
} from 'recharts';
import { AttendanceRecord } from '../types';
import { calculateDepartmentStats, formatMinutesToHHMM } from '../utils/dataParser';

interface DepartmentStatsProps {
  records: AttendanceRecord[];
  selectedEmpresa: string;
}

export const DepartmentStats: React.FC<DepartmentStatsProps> = ({ records, selectedEmpresa }) => {
  const filteredRecords = selectedEmpresa === 'TODAS'
    ? records
    : records.filter(r => r.empresa === selectedEmpresa);

  const deptStats = calculateDepartmentStats(filteredRecords);

  // Data for Recharts Bar Chart - Top Objectives with Late Arrivals
  const chartDataBar = deptStats
    .slice(0, 8)
    .map(d => ({
      name: d.objetivoName.length > 20 ? d.objetivoName.substring(0, 18) + '...' : d.objetivoName,
      fullName: d.objetivoName,
      aTiempo: d.aTiempoCount,
      tardanzas: d.llegadaTardeCount,
      totalDemoraMins: d.totalDemoraMinutos
    }));

  // Shift Symbol Distribution (M = Mañana, D = Diurno, N = Noche)
  const shiftCounts = filteredRecords.reduce((acc, r) => {
    if (r.condicionBono === 'Llegada Tarde') {
      const sym = r.simbolo || 'D';
      acc[sym] = (acc[sym] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const pieColors: Record<string, string> = {
    M: '#3b82f6', // blue
    D: '#f59e0b', // amber
    N: '#8b5cf6', // purple
    Otro: '#64748b'
  };

  const shiftLabels: Record<string, string> = {
    M: 'Turno Mañana (M)',
    D: 'Turno Diurno (D)',
    N: 'Turno Noche (N)'
  };

  const chartDataPie = Object.keys(shiftCounts).map(key => ({
    name: shiftLabels[key] || `Turno ${key}`,
    value: shiftCounts[key],
    color: pieColors[key] || '#64748b'
  }));

  const totalLateInFiltered = filteredRecords.filter(r => r.condicionBono === 'Llegada Tarde').length;
  const totalTotalInFiltered = filteredRecords.length;
  const overallPunctuality = totalTotalInFiltered > 0 
    ? Math.round(((totalTotalInFiltered - totalLateInFiltered) / totalTotalInFiltered) * 100)
    : 100;

  return (
    <div className="space-y-6">
      
      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-indigo-100 p-3 rounded-xl text-indigo-700">
            <Percent className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Puntualidad Global</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{overallPunctuality}%</div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>{totalTotalInFiltered - totalLateInFiltered} de {totalTotalInFiltered} a tiempo</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-amber-100 p-3 rounded-xl text-amber-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Centros con Incidencias</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {deptStats.filter(d => d.llegadaTardeCount > 0).length} <span className="text-sm font-normal text-slate-400">/ {deptStats.length}</span>
            </div>
            <div className="text-[11px] text-amber-600 font-semibold mt-0.5">
              {totalLateInFiltered} tardanzas totales
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-blue-100 p-3 rounded-xl text-blue-700">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Justificados</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {deptStats.reduce((acc, d) => acc + d.justificadosCount, 0)}
            </div>
            <div className="text-[11px] text-blue-600 font-semibold mt-0.5">
              Aprobados por Encargada
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-4">
          <div className="bg-purple-100 p-3 rounded-xl text-purple-700">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Demora Acumulada</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {formatMinutesToHHMM(filteredRecords.reduce((acc, r) => acc + r.demoraMinutos, 0))}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Tiempo total a recuperar
            </div>
          </div>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Bar Chart: Tardanzas por Objetivo */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                Llegadas Tarde por Objetivo / Dimensión (Top Afectados)
              </h3>
              <p className="text-xs text-slate-500">
                Comparativa de puntualidad vs incidencias en los centros principales
              </p>
            </div>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDataBar} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  formatter={(value, name) => [value, name === 'tardanzas' ? 'Llegadas Tarde' : 'A tiempo']}
                  labelFormatter={(label) => `Objetivo: ${label}`}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="aTiempo" fill="#10b981" radius={[4, 4, 0, 0]} name="A Tiempo" />
                <Bar dataKey="tardanzas" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Llegada Tarde" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Distribution by Shift Symbol */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 flex flex-col justify-between">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              Tardanzas por Turno / Símbolo
            </h3>
            <p className="text-xs text-slate-500">Distribución de retardos por franja horaria</p>
          </div>

          <div className="h-52 w-full">
            {chartDataPie.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sin datos de tardanzas en este filtro
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartDataPie}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartDataPie.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Department Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Desglose Detallado por Dimensión y Objetivo
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {deptStats.length} ubicaciones registradas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-900 text-slate-200 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3">Dimensión</th>
                <th className="p-3">Objetivo / Centro de Trabajo</th>
                <th className="p-3">Empresa</th>
                <th className="p-3 text-center">Fichajes Totales</th>
                <th className="p-3 text-center">A Tiempo</th>
                <th className="p-3 text-center">Llegadas Tarde</th>
                <th className="p-3 text-center">Justificadas</th>
                <th className="p-3 text-center">Demora Acumulada</th>
                <th className="p-3 text-center">% Puntualidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptStats.map((dept, idx) => (
                <tr key={`${dept.dimension}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 font-mono text-slate-600 font-semibold">{dept.dimension}</td>
                  <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{dept.objetivoName}</span>
                  </td>
                  <td className="p-3 text-slate-500">{dept.empresa}</td>
                  <td className="p-3 text-center font-bold text-slate-800">{dept.totalRegistros}</td>
                  <td className="p-3 text-center text-emerald-700 font-bold">{dept.aTiempoCount}</td>
                  <td className="p-3 text-center font-bold">
                    {dept.llegadaTardeCount > 0 ? (
                      <span className="text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full text-[11px]">
                        {dept.llegadaTardeCount}
                      </span>
                    ) : (
                      <span className="text-slate-300">0</span>
                    )}
                  </td>
                  <td className="p-3 text-center text-blue-700 font-bold">{dept.justificadosCount}</td>
                  <td className="p-3 text-center text-slate-800 font-medium">
                    {formatMinutesToHHMM(dept.totalDemoraMinutos)}
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      dept.porcentajePuntualidad >= 90
                        ? 'bg-emerald-100 text-emerald-800'
                        : dept.porcentajePuntualidad >= 75
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {dept.porcentajePuntualidad}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
