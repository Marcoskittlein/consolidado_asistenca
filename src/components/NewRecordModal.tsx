import React, { useState } from 'react';
import { X, UserPlus, Calendar, Clock, Building2, MapPin } from 'lucide-react';
import { AttendanceRecord } from '../types';
import { parseDemoraToMinutes } from '../data/sampleData';

interface NewRecordModalProps {
  onClose: () => void;
  onAddRecord: (newRecord: AttendanceRecord) => void;
  empresas: string[];
}

export const NewRecordModal: React.FC<NewRecordModalProps> = ({ onClose, onAddRecord, empresas }) => {
  const [empresa, setEmpresa] = useState(empresas[0] || 'UNION PATAGONICA SRL');
  const [legajo, setLegajo] = useState('');
  const [nombre, setNombre] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [dimension, setDimension] = useState('0100179999');
  const [simbolo, setSimbolo] = useState('D');
  const [horaInicioProgramada, setHoraInicioProgramada] = useState('07:00');
  const [demora, setDemora] = useState('0:00');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !legajo.trim() || !objetivo.trim()) return;

    const demoraMins = parseDemoraToMinutes(demora);
    const isLate = demoraMins > 0;

    const newRec: AttendanceRecord = {
      id: `manual-${Date.now()}`,
      fecha: new Date().toLocaleString('es-AR'),
      empresa,
      legajo,
      nombre,
      objetivo,
      dimension,
      simbolo,
      horaInicioProgramada,
      rangoCompleto: `${horaInicioProgramada} a 19:00`,
      horaInicioRango: horaInicioProgramada,
      demora,
      demoraMinutos: demoraMins,
      condicionBono: isLate ? 'Llegada Tarde' : 'A tiempo',
      mostrar: 'SI',
      estadoVerificacion: isLate ? 'Pendiente' : 'Verificado (Correcto)',
      descuentaBono: isLate
    };

    onAddRecord(newRec);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold">Agregar Nuevo Fichaje Manual</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Empresa:</label>
              <select
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="UNION PATAGONICA SRL">UNION PATAGONICA SRL</option>
                <option value="CBS SRL">CBS SRL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nº Legajo:</label>
              <input
                type="text"
                required
                placeholder="Ej: 205"
                value={legajo}
                onChange={(e) => setLegajo(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre Completo del Empleado:</label>
            <input
              type="text"
              required
              placeholder="APELLIDO, NOMBRE"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Objetivo / Centro de Trabajo:</label>
              <input
                type="text"
                required
                placeholder="Ej: ESCUELA PRIMARIA N° 234"
                value={objetivo}
                onChange={(e) => setObjetivo(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dimensión (Código):</label>
              <input
                type="text"
                placeholder="0100179942"
                value={dimension}
                onChange={(e) => setDimension(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Símbolo Turno:</label>
              <select
                value={simbolo}
                onChange={(e) => setSimbolo(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="D">D (Diurno)</option>
                <option value="M">M (Mañana)</option>
                <option value="N">N (Noche)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hora Inicio Prog.:</label>
              <input
                type="text"
                placeholder="07:00"
                value={horaInicioProgramada}
                onChange={(e) => setHoraInicioProgramada(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Demora (HH:MM):</label>
              <input
                type="text"
                placeholder="0:00 ó 0:15"
                value={demora}
                onChange={(e) => setDemora(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition shadow-sm cursor-pointer"
            >
              Guardar Fichaje
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
