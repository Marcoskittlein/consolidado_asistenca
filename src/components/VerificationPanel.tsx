import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Search, 
  Check, 
  X, 
  MessageSquare, 
  ShieldAlert, 
  CheckSquare, 
  Square,
  Building,
  MapPin,
  Calendar,
  Sparkles,
  FileCheck,
  ScanFace,
  SlidersHorizontal,
  RotateCcw
} from 'lucide-react';
import { AttendanceRecord, VerificationReason, VerificationStatus } from '../types';
import { formatMinutesToHHMM } from '../utils/dataParser';

interface VerificationPanelProps {
  records: AttendanceRecord[];
  onOpenJustifyModal: (record: AttendanceRecord) => void;
  onBatchJustify: (ids: string[], reason: VerificationReason, notes: string, discountsBonus: boolean) => void;
  onQuickApprove: (id: string) => void;
  onQuickSancionar: (id: string) => void;
  selectedEmpresa: string;
}

export const VerificationPanel: React.FC<VerificationPanelProps> = ({
  records,
  onOpenJustifyModal,
  onBatchJustify,
  onQuickApprove,
  onQuickSancionar,
  selectedEmpresa
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('Pendiente'); 
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchReason, setBatchReason] = useState<VerificationReason>('Fichaje FaceID Válido');
  const [batchNotes, setBatchNotes] = useState('');
  const [batchDescuentaBono, setBatchDescuentaBono] = useState(false);
  const [showBatchBox, setShowBatchBox] = useState(false);

  // Field specific filters
  const [objetivoFilter, setObjetivoFilter] = useState('');
  const [legajoFilter, setLegajoFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Filter records: focus on "Llegada Tarde"
  const lateRecords = useMemo(() => {
    return records.filter(r => {
      const matchesEmpresa = selectedEmpresa === 'TODAS' || r.empresa === selectedEmpresa;
      const isLate = r.condicionBono === 'Llegada Tarde';
      if (!matchesEmpresa || !isLate) return false;

      if (objetivoFilter && !r.objetivo.toLowerCase().includes(objetivoFilter.toLowerCase())) return false;
      if (legajoFilter && !r.legajo.toLowerCase().includes(legajoFilter.toLowerCase())) return false;

      const matchesSearch = 
        r.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.legajo.includes(searchTerm) ||
        r.objetivo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.dimension.includes(searchTerm);

      if (!matchesSearch) return false;

      if (filterStatus === 'Todos') return true;
      return r.estadoVerificacion === filterStatus;
    });
  }, [records, selectedEmpresa, filterStatus, searchTerm, objetivoFilter, legajoFilter]);

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const selectAll = () => {
    if (selectedIds.length === lateRecords.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(lateRecords.map(r => r.id));
    }
  };

  const handleApplyBatch = () => {
    if (selectedIds.length === 0) return;
    onBatchJustify(selectedIds, batchReason, batchNotes || 'Verificación masiva por auditor', batchDescuentaBono);
    setSelectedIds([]);
    setShowBatchBox(false);
  };

  const pendingCount = records.filter(r => r.condicionBono === 'Llegada Tarde' && r.estadoVerificacion === 'Pendiente').length;

  return (
    <div className="space-y-6">
      
      {/* Top Banner Guidance */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-700/50 rounded-2xl p-5 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="bg-indigo-600/30 border border-indigo-500/40 p-2.5 rounded-xl text-indigo-300 mt-0.5 shrink-0">
            <ScanFace className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Auditoría & Verificación de Registros FaceID
            </h2>
            <p className="text-xs text-indigo-200 mt-0.5 max-w-2xl">
              Verifique los datos emitidos por el reloj biométrico FaceID. Verifique si la llegada tarde es real o si responde a una falla de lectura de cámara o duplicación para mantener o ajustar el bono.
            </p>
          </div>
        </div>

        {/* Action quick badge */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5 flex items-center space-x-3 shrink-0">
          <Clock className="w-5 h-5 text-amber-400" />
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Fichajes Pendientes</div>
            <div className="text-base font-bold text-amber-300">
              {pendingCount} por auditar
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por Nombre, Legajo, Objetivo o Dimensión..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filtros</span>
          </button>

          {/* Status Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium space-x-1 overflow-x-auto">
            {[
              { id: 'Pendiente', label: '⏳ Pendientes' },
              { id: 'Verificado (Correcto)', label: '✅ Válidos' },
              { id: 'Error Lectura FaceID', label: '📷 Error FaceID' },
              { id: 'Ajustado / Excepción', label: '⚙️ Ajustados' },
              { id: 'Inconsistencia / Rechazado', label: '🚫 Inconsistentes' },
              { id: 'Todos', label: '📋 Todos' }
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setFilterStatus(st.id)}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap text-xs ${
                  filterStatus === st.id
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {showFilters && (
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Filtrar por Objetivo:</label>
              <input
                type="text"
                placeholder="Nombre del objetivo/centro..."
                value={objetivoFilter}
                onChange={(e) => setObjetivoFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Filtrar por Legajo:</label>
              <input
                type="text"
                placeholder="Nº Legajo..."
                value={legajoFilter}
                onChange={(e) => setLegajoFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
              />
            </div>
          </div>
        )}

        {/* Batch Selection Banner */}
        {selectedIds.length > 0 && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2 font-medium text-indigo-900">
              <CheckSquare className="w-4 h-4 text-indigo-600" />
              <span>{selectedIds.length} fichajes seleccionados para verificación masiva</span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowBatchBox(!showBatchBox)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-1.5 rounded-lg transition flex items-center space-x-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Verificar Seleccionados ({selectedIds.length})</span>
              </button>

              <button
                onClick={() => setSelectedIds([])}
                className="text-slate-500 hover:text-slate-700 underline font-medium cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Batch Justification Options Box */}
        {showBatchBox && selectedIds.length > 0 && (
          <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3 border border-indigo-500/30 animate-fade-in">
            <div className="font-semibold text-xs text-indigo-300">
              Verificación Masiva de Datos FaceID ({selectedIds.length} registros)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Resultado de la Auditoría:</label>
                <select
                  value={batchReason}
                  onChange={(e) => setBatchReason(e.target.value as VerificationReason)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Fichaje FaceID Válido">Fichaje FaceID Válido</option>
                  <option value="Error de Lectura / Reconocimiento FaceID">Error de Lectura / Reconocimiento FaceID</option>
                  <option value="Marca Duplicada / Falso Disparo">Marca Duplicada / Falso Disparo</option>
                  <option value="Ingreso Autorizado por Jefatura">Ingreso Autorizado por Jefatura</option>
                  <option value="Cambio de Turno / Horario No Cargado">Cambio de Turno / Horario No Cargado</option>
                  <option value="Inconsistencia en Registro">Inconsistencia en Registro</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Observaciones / Detalle Auditoría:</label>
                <input
                  type="text"
                  placeholder="Ej: Verificado con parte diario de supervisor..."
                  value={batchNotes}
                  onChange={(e) => setBatchNotes(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!batchDescuentaBono}
                  onChange={(e) => setBatchDescuentaBono(!e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-medium text-emerald-400">Mantener Bono de Presentismo (Sin Descuento)</span>
              </label>

              <button
                onClick={handleApplyBatch}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-1.5 rounded-lg text-xs transition cursor-pointer shadow-sm"
              >
                Aplicar Verificación a los {selectedIds.length} registros
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Incidences Cards Grid */}
      {lateRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3 opacity-90" />
          <h3 className="text-base font-bold text-slate-800">No hay registros que coincidan con los criterios</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Actualmente no hay fichajes pendientes o en estado "{filterStatus}" para la empresa y filtros seleccionados.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          
          {/* Select all header bar */}
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-slate-500">
            <div className="flex items-center space-x-2">
              <button 
                onClick={selectAll}
                className="flex items-center space-x-1.5 hover:text-slate-800 cursor-pointer"
              >
                {selectedIds.length === lateRecords.length && lateRecords.length > 0 ? (
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>Seleccionar Todos ({lateRecords.length})</span>
              </button>
            </div>
            <span>Mostrando {lateRecords.length} fichajes en revisión</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lateRecords.map((rec) => {
              const isSelected = selectedIds.includes(rec.id);

              return (
                <div
                  key={rec.id}
                  className={`bg-white rounded-2xl border transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between overflow-hidden relative ${
                    isSelected ? 'ring-2 ring-indigo-500 border-indigo-400 bg-indigo-50/20' : 'border-slate-200'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => toggleSelect(rec.id)}
                          className="text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        <div>
                          <div className="text-xs font-bold text-slate-900 leading-tight flex items-center gap-1.5">
                            <span>{rec.nombre}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Legajo: <span className="font-semibold text-slate-700">#{rec.legajo}</span>
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        rec.estadoVerificacion === 'Pendiente'
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : rec.estadoVerificacion === 'Verificado (Correcto)'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : rec.estadoVerificacion === 'Error Lectura FaceID'
                          ? 'bg-sky-100 text-sky-800 border-sky-300'
                          : rec.estadoVerificacion === 'Ajustado / Excepción'
                          ? 'bg-purple-100 text-purple-800 border-purple-300'
                          : 'bg-rose-100 text-rose-800 border-rose-300'
                      }`}>
                        {rec.estadoVerificacion}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3 text-xs flex-1">
                    {/* Facility / Location */}
                    <div className="flex items-start space-x-2 text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="font-medium text-slate-800 leading-snug">
                        {rec.objetivo}
                        <div className="text-[10px] text-slate-400 font-normal">
                          Dimensión: {rec.dimension} | {rec.empresa}
                        </div>
                      </div>
                    </div>

                    {/* Schedule & Timing Box */}
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Lector FaceID:</span>
                        <span className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {rec.fecha}
                        </span>
                      </div>

                      <div>
                        <span className="text-slate-400 block text-[10px]">Turno / Demora:</span>
                        <span className="font-bold text-amber-600 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-amber-500" />
                          Prog: {rec.horaInicioProgramada} hs (+{rec.demora})
                        </span>
                      </div>
                    </div>

                    {/* Verification details if existing */}
                    {rec.motivoVerificacion && (
                      <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-lg p-2.5 text-[11px] text-indigo-900 space-y-0.5">
                        <div className="font-bold text-indigo-800 flex items-center gap-1">
                          <ScanFace className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Auditoría: {rec.motivoVerificacion}</span>
                        </div>
                        {rec.observaciones && (
                          <div className="text-slate-600 italic pl-4 text-[10px]">
                            "{rec.observaciones}"
                          </div>
                        )}
                        <div className="text-[10px] text-indigo-700 font-semibold pt-1">
                          Bono Presentismo: {rec.descuentaBono ? '❌ Se Descuenta' : '✅ Mantiene Bono'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions Footer */}
                  <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-1">
                    <button
                      onClick={() => onOpenJustifyModal(rec)}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-2.5 py-1.5 rounded-lg transition text-[11px] flex items-center justify-center space-x-1 shadow-xs cursor-pointer"
                    >
                      <ScanFace className="w-3.5 h-3.5" />
                      <span>{rec.motivoVerificacion ? 'Editar Verificación' : 'Verificar Fichaje'}</span>
                    </button>

                    <button
                      onClick={() => onQuickApprove(rec.id)}
                      title="Aprobar como válido sin descuento"
                      className="p-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg transition border border-emerald-300 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onQuickSancionar(rec.id)}
                      title="Confirmar tardanza real y descontar bono"
                      className="p-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg transition border border-rose-300 cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

