import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  ArrowUpDown,
  Eye,
  EyeOff,
  Layers,
  ChevronDown,
  ChevronRight,
  X,
  SlidersHorizontal,
  ScanFace,
  RotateCcw
} from 'lucide-react';
import { AttendanceRecord, GroupableField, FilterCriteria } from '../types';
import { formatMinutesToHHMM } from '../utils/dataParser';

interface AttendanceTableProps {
  records: AttendanceRecord[];
  onOpenJustifyModal: (record: AttendanceRecord) => void;
  onDeleteRecord: (id: string) => void;
  onToggleMostrar: (id: string) => void;
  selectedEmpresa: string;
}

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  records,
  onOpenJustifyModal,
  onDeleteRecord,
  onToggleMostrar,
  selectedEmpresa
}) => {
  // Advanced Filter state
  const [filters, setFilters] = useState<FilterCriteria>({
    empresa: selectedEmpresa || 'TODAS',
    objetivo: '',
    dimension: '',
    legajo: '',
    nombre: '',
    condicionBono: 'TODAS',
    estadoVerificacion: 'TODOS',
    simbolo: 'TODOS',
    searchQuery: ''
  });

  // Grouping state
  const [groupBy, setGroupBy] = useState<GroupableField>('ninguno');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Sorting
  const [sortField, setSortField] = useState<keyof AttendanceRecord>('fecha');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Pagination for flat view
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  // Toggle filter panel expand
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  // Synchronize company selection from parent header
  React.useEffect(() => {
    if (selectedEmpresa) {
      setFilters(prev => ({ ...prev, empresa: selectedEmpresa }));
    }
  }, [selectedEmpresa]);

  // Handle individual filter change
  const handleFilterChange = (key: keyof FilterCriteria, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      empresa: 'TODAS',
      objetivo: '',
      dimension: '',
      legajo: '',
      nombre: '',
      condicionBono: 'TODAS',
      estadoVerificacion: 'TODOS',
      simbolo: 'TODOS',
      searchQuery: ''
    });
    setCurrentPage(1);
  };

  // Filter logic
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      // Empresa
      if (filters.empresa !== 'TODAS' && r.empresa !== filters.empresa) return false;
      // Condición Bono
      if (filters.condicionBono !== 'TODAS' && r.condicionBono !== filters.condicionBono) return false;
      // Estado Verificación
      if (filters.estadoVerificacion !== 'TODOS' && r.estadoVerificacion !== filters.estadoVerificacion) return false;
      // Símbolo Turno
      if (filters.simbolo !== 'TODOS' && r.simbolo !== filters.simbolo) return false;

      // Text fields
      if (filters.objetivo && !r.objetivo.toLowerCase().includes(filters.objetivo.toLowerCase())) return false;
      if (filters.dimension && !r.dimension.toLowerCase().includes(filters.dimension.toLowerCase())) return false;
      if (filters.legajo && !r.legajo.toLowerCase().includes(filters.legajo.toLowerCase())) return false;
      if (filters.nombre && !r.nombre.toLowerCase().includes(filters.nombre.toLowerCase())) return false;

      // Global search
      if (filters.searchQuery) {
        const q = filters.searchQuery.toLowerCase();
        const matchesGlobal = 
          r.nombre.toLowerCase().includes(q) ||
          r.legajo.toLowerCase().includes(q) ||
          r.objetivo.toLowerCase().includes(q) ||
          r.dimension.toLowerCase().includes(q) ||
          r.empresa.toLowerCase().includes(q) ||
          r.fecha.toLowerCase().includes(q);
        if (!matchesGlobal) return false;
      }

      return true;
    });
  }, [records, filters]);

  // Sorting logic
  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      const valA = a[sortField] ?? '';
      const valB = b[sortField] ?? '';
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [filteredRecords, sortField, sortAsc]);

  const handleSort = (field: keyof AttendanceRecord) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Grouping logic
  const groupedData = useMemo(() => {
    if (groupBy === 'ninguno') return [];

    const map = new Map<string, AttendanceRecord[]>();

    sortedRecords.forEach(rec => {
      let key = '';
      switch (groupBy) {
        case 'empresa': key = rec.empresa || 'Sin Empresa'; break;
        case 'objetivo': key = rec.objetivo || 'Sin Objetivo'; break;
        case 'dimension': key = `Dimensión: ${rec.dimension}`; break;
        case 'legajo': key = `Legajo #${rec.legajo} - ${rec.nombre}`; break;
        case 'nombre': key = rec.nombre; break;
        case 'condicionBono': key = `Condición: ${rec.condicionBono}`; break;
        case 'estadoVerificacion': key = `Estado Auditoría: ${rec.estadoVerificacion}`; break;
        case 'simbolo': key = `Turno Símbolo: ${rec.simbolo}`; break;
        default: key = 'General';
      }

      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(rec);
    });

    return Array.from(map.entries()).map(([groupName, items]) => {
      const lateCount = items.filter(r => r.condicionBono === 'Llegada Tarde').length;
      const verifiedCount = items.filter(r => r.estadoVerificacion !== 'Pendiente').length;
      const totalDelayMins = items.reduce((acc, r) => acc + r.demoraMinutos, 0);

      return {
        groupName,
        items,
        totalCount: items.length,
        lateCount,
        verifiedCount,
        totalDelayMins
      };
    });
  }, [sortedRecords, groupBy]);

  const toggleGroupCollapse = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Pagination for non-grouped flat view
  const totalPages = Math.ceil(sortedRecords.length / pageSize) || 1;
  const paginatedFlatRecords = sortedRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Active filters count indicator
  const activeFiltersCount = [
    filters.empresa !== 'TODAS',
    filters.condicionBono !== 'TODAS',
    filters.estadoVerificacion !== 'TODOS',
    filters.simbolo !== 'TODOS',
    !!filters.objetivo,
    !!filters.dimension,
    !!filters.legajo,
    !!filters.nombre,
    !!filters.searchQuery
  ].filter(Boolean).length;

  return (
    <div className="space-y-4">

      {/* Top Filter & Grouping Control Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        
        {/* Main Bar: Search + Group By Selector + Advanced Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Global Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar libremente por Nombre, Legajo, Objetivo, Dimensión, Empresa..."
              value={filters.searchQuery}
              onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {filters.searchQuery && (
              <button 
                onClick={() => handleFilterChange('searchQuery', '')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grouping Selector & Filter Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* GROUP BY SELECTOR */}
            <div className="flex items-center space-x-1.5 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-1.5 text-xs">
              <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-bold text-indigo-900 shrink-0">Agrupar por:</span>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as GroupableField)}
                className="bg-transparent font-semibold text-indigo-700 focus:outline-none cursor-pointer"
              >
                <option value="ninguno">Ninguno (Planilla Plana)</option>
                <option value="empresa">Empresa</option>
                <option value="objetivo">Objetivo / Centro de Trabajo</option>
                <option value="dimension">Dimensión (Código)</option>
                <option value="legajo">Número de Legajo</option>
                <option value="nombre">Nombre de Empleado</option>
                <option value="condicionBono">Condición (A tiempo / Llegada Tarde)</option>
                <option value="estadoVerificacion">Estado de Verificación FaceID</option>
                <option value="simbolo">Símbolo de Turno (D / M / N)</option>
              </select>
            </div>

            {/* Toggle Advanced Filters */}
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                showAdvancedFilters || activeFiltersCount > 0
                  ? 'bg-slate-900 text-white border-slate-800'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros Específicos</span>
              {activeFiltersCount > 0 && (
                <span className="bg-indigo-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {activeFiltersCount > 0 && (
              <button
                onClick={handleClearFilters}
                className="text-slate-500 hover:text-rose-600 text-xs font-medium flex items-center gap-1 cursor-pointer underline px-1"
                title="Restablecer todos los filtros"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpiar</span>
              </button>
            )}

          </div>
        </div>

        {/* Collapsible Advanced Multi-Field Filters */}
        {showAdvancedFilters && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-3 animate-fade-in text-xs">
            <div className="font-bold text-slate-800 flex items-center justify-between text-xs">
              <span>Filtrar por Campos Individuales:</span>
              <span className="text-slate-500 font-normal text-[11px]">Criterios combinados en tiempo real</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              
              {/* Filter Empresa */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Empresa</label>
                <select
                  value={filters.empresa}
                  onChange={(e) => handleFilterChange('empresa', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="TODAS">Todas</option>
                  <option value="UNION PATAGONICA SRL">UNION PATAGONICA SRL</option>
                  <option value="CBS SRL">CBS SRL</option>
                </select>
              </div>

              {/* Filter Legajo */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Nº Legajo</label>
                <input
                  type="text"
                  placeholder="Ej: 205"
                  value={filters.legajo}
                  onChange={(e) => handleFilterChange('legajo', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                />
              </div>

              {/* Filter Nombre */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Nombre</label>
                <input
                  type="text"
                  placeholder="Ej: Segovia"
                  value={filters.nombre}
                  onChange={(e) => handleFilterChange('nombre', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                />
              </div>

              {/* Filter Objetivo */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Objetivo / Centro</label>
                <input
                  type="text"
                  placeholder="Ej: Escuela 234"
                  value={filters.objetivo}
                  onChange={(e) => handleFilterChange('objetivo', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                />
              </div>

              {/* Filter Dimensión */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Dimensión</label>
                <input
                  type="text"
                  placeholder="Ej: 0100179"
                  value={filters.dimension}
                  onChange={(e) => handleFilterChange('dimension', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                />
              </div>

              {/* Filter Condición Bono */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Condición</label>
                <select
                  value={filters.condicionBono}
                  onChange={(e) => handleFilterChange('condicionBono', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="TODAS">Todas</option>
                  <option value="A tiempo">A tiempo</option>
                  <option value="Llegada Tarde">Llegada Tarde</option>
                </select>
              </div>

              {/* Filter Estado Verificación */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Verificación</label>
                <select
                  value={filters.estadoVerificacion}
                  onChange={(e) => handleFilterChange('estadoVerificacion', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="TODOS">Todos</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="Verificado (Correcto)">Verificado (Correcto)</option>
                  <option value="Error Lectura FaceID">Error Lectura FaceID</option>
                  <option value="Ajustado / Excepción">Ajustado / Excepción</option>
                  <option value="Inconsistencia / Rechazado">Inconsistencia / Rechazado</option>
                </select>
              </div>

              {/* Filter Símbolo */}
              <div>
                <label className="block font-semibold text-slate-600 text-[10px] uppercase mb-1">Símbolo Turno</label>
                <select
                  value={filters.simbolo}
                  onChange={(e) => handleFilterChange('simbolo', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="TODOS">Todos</option>
                  <option value="D">D (Diurno)</option>
                  <option value="M">M (Mañana)</option>
                  <option value="N">N (Noche)</option>
                </select>
              </div>

            </div>
          </div>
        )}

        {/* Results summary bar */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <div>
            Total encontrados: <strong className="text-slate-800">{sortedRecords.length}</strong> de {records.length} registros
          </div>

          {groupBy !== 'ninguno' && (
            <div className="font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200 text-[11px]">
              Agrupados en {groupedData.length} grupos
            </div>
          )}
        </div>

      </div>

      {/* Main Content Area: Grouped View OR Flat Table */}
      {groupBy !== 'ninguno' ? (
        
        /* GROUPED VIEW ACCORDIONS */
        <div className="space-y-4">
          {groupedData.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
              No hay registros que coincidan con los filtros aplicados.
            </div>
          ) : (
            groupedData.map((group) => {
              const isCollapsed = collapsedGroups[group.groupName];

              return (
                <div key={group.groupName} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  
                  {/* Group Header Bar */}
                  <button
                    onClick={() => toggleGroupCollapse(group.groupName)}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white p-3.5 flex flex-wrap items-center justify-between gap-3 transition cursor-pointer text-left"
                  >
                    <div className="flex items-center space-x-3">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-indigo-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-indigo-400 shrink-0" />
                      )}
                      <div>
                        <div className="font-bold text-sm text-white flex items-center gap-2">
                          <span>{group.groupName}</span>
                        </div>
                      </div>
                    </div>

                    {/* Group Badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="bg-slate-800 border border-slate-700 text-slate-200 font-semibold px-2.5 py-0.5 rounded-full text-[11px]">
                        {group.totalCount} fichajes
                      </span>

                      {group.lateCount > 0 ? (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                          ⚠️ {group.lateCount} tardanzas ({formatMinutesToHHMM(group.totalDelayMins)})
                        </span>
                      ) : (
                        <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium px-2.5 py-0.5 rounded-full text-[11px]">
                          Puntualidad 100%
                        </span>
                      )}

                      <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium px-2.5 py-0.5 rounded-full text-[11px]">
                        {group.verifiedCount}/{group.totalCount} auditados
                      </span>
                    </div>
                  </button>

                  {/* Group Records Table (when expanded) */}
                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-100 text-slate-700 font-semibold text-[11px] border-b border-slate-200">
                          <tr>
                            <th className="p-3">Fecha</th>
                            <th className="p-3">Empresa</th>
                            <th className="p-3">Legajo</th>
                            <th className="p-3">Nombre</th>
                            <th className="p-3">Objetivo</th>
                            <th className="p-3">Dimensión</th>
                            <th className="p-3 text-center">Símbolo</th>
                            <th className="p-3">Hora Inicio</th>
                            <th className="p-3 text-center">Demora</th>
                            <th className="p-3">Condición</th>
                            <th className="p-3">Estado Auditoría FaceID</th>
                            <th className="p-3 text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {group.items.map((row) => (
                            <tr key={row.id} className="hover:bg-slate-50 transition">
                              <td className="p-3 font-medium text-slate-900 whitespace-nowrap">{row.fecha}</td>
                              <td className="p-3 text-slate-600 whitespace-nowrap">{row.empresa}</td>
                              <td className="p-3 font-mono font-bold text-slate-800">{row.legajo}</td>
                              <td className="p-3 font-semibold text-slate-900 whitespace-nowrap">{row.nombre}</td>
                              <td className="p-3 text-slate-700 max-w-[180px] truncate" title={row.objetivo}>{row.objetivo}</td>
                              <td className="p-3 text-slate-500 font-mono text-[11px]">{row.dimension}</td>
                              <td className="p-3 text-center">
                                <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-[10px]">
                                  {row.simbolo}
                                </span>
                              </td>
                              <td className="p-3 text-slate-800 font-medium">{row.horaInicioProgramada}</td>
                              <td className="p-3 text-center font-semibold">
                                {row.demora !== '0:00' ? (
                                  <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                                    +{row.demora}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">0:00</span>
                                )}
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  row.condicionBono === 'A tiempo'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}>
                                  <span>{row.condicionBono}</span>
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                  row.estadoVerificacion === 'Verificado (Correcto)'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : row.estadoVerificacion === 'Error Lectura FaceID'
                                    ? 'bg-sky-100 text-sky-800'
                                    : row.estadoVerificacion === 'Ajustado / Excepción'
                                    ? 'bg-purple-100 text-purple-800'
                                    : row.estadoVerificacion === 'Inconsistencia / Rechazado'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800 font-bold'
                                }`}>
                                  {row.estadoVerificacion}
                                </span>
                                {row.motivoVerificacion && (
                                  <div className="text-[10px] text-slate-500 italic truncate max-w-[130px]" title={row.motivoVerificacion}>
                                    {row.motivoVerificacion}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 text-right whitespace-nowrap space-x-1">
                                <button
                                  onClick={() => onOpenJustifyModal(row)}
                                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2 py-1 rounded-lg border border-indigo-200 transition cursor-pointer text-[11px] font-medium inline-flex items-center gap-1"
                                >
                                  <ScanFace className="w-3.5 h-3.5" />
                                  <span>Verificar</span>
                                </button>
                                <button
                                  onClick={() => onDeleteRecord(row.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>
              );
            })
          )}
        </div>

      ) : (

        /* FLAT UNGROUPED TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-900 text-slate-200 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('fecha')}>
                    <div className="flex items-center space-x-1">
                      <span>Fecha</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('empresa')}>Empresa</th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('legajo')}>Legajo</th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('nombre')}>Nombre</th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('objetivo')}>Objetivo</th>
                  <th className="p-3 cursor-pointer hover:text-white" onClick={() => handleSort('dimension')}>Dimensión</th>
                  <th className="p-3 text-center">Símbolo</th>
                  <th className="p-3">Hora Inicio</th>
                  <th className="p-3">Rango</th>
                  <th className="p-3 text-center">Demora</th>
                  <th className="p-3">Condición</th>
                  <th className="p-3">Auditoría FaceID</th>
                  <th className="p-3 text-center">Mostrar</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedFlatRecords.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="p-8 text-center text-slate-400">
                      No se encontraron registros que coincidan con los filtros de búsqueda.
                    </td>
                  </tr>
                ) : (
                  paginatedFlatRecords.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-medium text-slate-900 whitespace-nowrap">{row.fecha}</td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">{row.empresa}</td>
                      <td className="p-3 font-mono font-bold text-slate-800">{row.legajo}</td>
                      <td className="p-3 font-semibold text-slate-900 whitespace-nowrap">{row.nombre}</td>
                      <td className="p-3 text-slate-700 font-medium max-w-[180px] truncate" title={row.objetivo}>{row.objetivo}</td>
                      <td className="p-3 text-slate-500 font-mono text-[11px]">{row.dimension}</td>
                      <td className="p-3 text-center">
                        <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-[10px]">
                          {row.simbolo}
                        </span>
                      </td>
                      <td className="p-3 text-slate-800 font-medium">{row.horaInicioProgramada}</td>
                      <td className="p-3 text-slate-500 whitespace-nowrap text-[11px]">{row.rangoCompleto}</td>
                      <td className="p-3 text-center font-semibold">
                        {row.demora !== '0:00' ? (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                            +{row.demora}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">0:00</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          row.condicionBono === 'A tiempo'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {row.condicionBono === 'A tiempo' ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Clock className="w-3 h-3 text-amber-600" />
                          )}
                          <span>{row.condicionBono}</span>
                        </span>
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                          row.estadoVerificacion === 'Verificado (Correcto)'
                            ? 'bg-emerald-100 text-emerald-800'
                            : row.estadoVerificacion === 'Error Lectura FaceID'
                            ? 'bg-sky-100 text-sky-800'
                            : row.estadoVerificacion === 'Ajustado / Excepción'
                            ? 'bg-purple-100 text-purple-800'
                            : row.estadoVerificacion === 'Inconsistencia / Rechazado'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800 font-bold'
                        }`}>
                          {row.estadoVerificacion}
                        </span>
                        {row.motivoVerificacion && (
                          <div className="text-[10px] text-slate-500 italic truncate max-w-[120px]" title={row.motivoVerificacion}>
                            {row.motivoVerificacion}
                          </div>
                        )}
                      </td>

                      <td className="p-3 text-center">
                        <button
                          onClick={() => onToggleMostrar(row.id)}
                          className={`p-1 rounded hover:bg-slate-100 transition cursor-pointer ${
                            row.mostrar === 'SI' || row.mostrar === true ? 'text-indigo-600' : 'text-slate-300'
                          }`}
                          title="Alternar visibilidad en reporte"
                        >
                          {row.mostrar === 'SI' || row.mostrar === true ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      <td className="p-3 text-right whitespace-nowrap space-x-1">
                        <button
                          onClick={() => onOpenJustifyModal(row)}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-1.5 rounded-lg border border-indigo-200 transition cursor-pointer"
                          title="Verificar Fichaje FaceID"
                        >
                          <ScanFace className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteRecord(row.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                          title="Eliminar Registro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer for Flat View */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              Mostrando {sortedRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} a {Math.min(currentPage * pageSize, sortedRecords.length)} de {sortedRecords.length} registros
            </div>

            <div className="flex items-center space-x-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                Anterior
              </button>
              <span className="px-3 font-semibold text-slate-800">
                Página {currentPage} de {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>

      )}

    </div>
  );
};
