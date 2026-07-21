import React, { useState } from 'react';
import { X, Check, ShieldAlert, MessageSquare, Clock, User, Calendar, MapPin, ScanFace, AlertTriangle } from 'lucide-react';
import { AttendanceRecord, VerificationReason, VerificationStatus } from '../types';

interface JustifyModalProps {
  record: AttendanceRecord;
  onClose: () => void;
  onSave: (
    id: string,
    status: VerificationStatus,
    reason: VerificationReason,
    notes: string,
    descuentaBono: boolean,
    evaluadoPor: string
  ) => void;
}

export const JustifyModal: React.FC<JustifyModalProps> = ({ record, onClose, onSave }) => {
  const [status, setStatus] = useState<VerificationStatus>(record.estadoVerificacion || 'Verificado (Correcto)');
  const [reason, setReason] = useState<VerificationReason>(record.motivoVerificacion || 'Fichaje FaceID Válido');
  const [notes, setNotes] = useState(record.observaciones || '');
  const [descuentaBono, setDescuentaBono] = useState(record.descuentaBono ?? false);
  const [evaluadoPor, setEvaluadoPor] = useState(record.evaluadoPor || 'Auditor de Asistencia');

  const handleStatusSelect = (newStatus: VerificationStatus) => {
    setStatus(newStatus);
    if (newStatus === 'Verificado (Correcto)') {
      setReason('Fichaje FaceID Válido');
      setDescuentaBono(false);
    } else if (newStatus === 'Error Lectura FaceID') {
      setReason('Error de Lectura / Reconocimiento FaceID');
      setDescuentaBono(false);
    } else if (newStatus === 'Ajustado / Excepción') {
      setReason('Ingreso Autorizado por Jefatura');
      setDescuentaBono(false);
    } else if (newStatus === 'Inconsistencia / Rechazado') {
      setReason('Inconsistencia en Registro');
      setDescuentaBono(true);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(record.id, status, reason, notes, descuentaBono, evaluadoPor);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <ScanFace className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold">Auditoría & Verificación de Datos FaceID</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          
          {/* Employee & FaceID Record Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <span>{record.nombre}</span>
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700">FaceID</span>
                </div>
                <div className="text-slate-500 mt-0.5">Legajo: #{record.legajo} | Empresa: {record.empresa}</div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                record.demoraMinutos > 0
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
              }`}>
                {record.demoraMinutos > 0 ? `+${record.demora} Demora registrada` : 'A tiempo'}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="truncate" title={record.objetivo}>{record.objetivo}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{record.fecha}</span>
              </div>
            </div>
            
            <div className="text-[11px] text-slate-500 bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between">
              <span>Programado: <strong className="text-slate-700">{record.horaInicioProgramada} hs</strong> ({record.simbolo})</span>
              <span>Rango: <strong className="text-slate-700">{record.rangoCompleto}</strong></span>
            </div>
          </div>

          {/* Verification Decision */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Resultado de la Verificación:
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleStatusSelect('Verificado (Correcto)')}
                className={`p-2.5 rounded-xl border text-left font-semibold transition cursor-pointer flex flex-col justify-between ${
                  status === 'Verificado (Correcto)'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>✅ Confirmar Válido</span>
                <span className="text-[10px] font-normal opacity-90 mt-1">El dato FaceID es correcto</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusSelect('Error Lectura FaceID')}
                className={`p-2.5 rounded-xl border text-left font-semibold transition cursor-pointer flex flex-col justify-between ${
                  status === 'Error Lectura FaceID'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>📷 Error de FaceID</span>
                <span className="text-[10px] font-normal opacity-90 mt-1">Falla de cámara/reconocimiento</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusSelect('Ajustado / Excepción')}
                className={`p-2.5 rounded-xl border text-left font-semibold transition cursor-pointer flex flex-col justify-between ${
                  status === 'Ajustado / Excepción'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>⚙️ Ajustado / Excepción</span>
                <span className="text-[10px] font-normal opacity-90 mt-1">Autorización previa / Cambio</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusSelect('Inconsistencia / Rechazado')}
                className={`p-2.5 rounded-xl border text-left font-semibold transition cursor-pointer flex flex-col justify-between ${
                  status === 'Inconsistencia / Rechazado'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>🚫 Confirmar Tardanza / Inconsistente</span>
                <span className="text-[10px] font-normal opacity-90 mt-1">Aplica descuento de bono</span>
              </button>
            </div>
          </div>

          {/* Verification Reason Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Motivo o Categoría de la Auditoría:
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as VerificationReason)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="Fichaje FaceID Válido">Fichaje FaceID Válido</option>
              <option value="Error de Lectura / Reconocimiento FaceID">Error de Lectura / Reconocimiento FaceID</option>
              <option value="Marca Duplicada / Falso Disparo">Marca Duplicada / Falso Disparo</option>
              <option value="Ingreso Autorizado por Jefatura">Ingreso Autorizado por Jefatura</option>
              <option value="Cambio de Turno / Horario No Cargado">Cambio de Turno / Horario No Cargado</option>
              <option value="Falla Técnica de Terminal / Red">Falla Técnica de Terminal / Red</option>
              <option value="Inconsistencia en Registro">Inconsistencia en Registro</option>
              <option value="Otro">Otro Motivo</option>
            </select>
          </div>

          {/* Observations / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notas de la Persona que Verifica:
            </label>
            <textarea
              rows={3}
              placeholder="Indique detalles de la verificación o corroboración con supervisor..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Auditor Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre de la Persona que Verifica:
            </label>
            <input
              type="text"
              value={evaluadoPor}
              onChange={(e) => setEvaluadoPor(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Bonus Impact Toggle */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Efecto en Bono Presentismo</span>
              <span className="text-[11px] text-slate-500 block">
                {descuentaBono ? '⚠️ Descuenta Bono (Tardanza Confirmada)' : '✅ Mantiene Bono Presentismo'}
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={!descuentaBono}
                onChange={(e) => setDescuentaBono(!e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {/* Buttons Footer */}
          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 border border-slate-300 rounded-xl hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-sm cursor-pointer"
            >
              Guardar Verificación
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

