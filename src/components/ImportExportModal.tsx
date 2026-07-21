import React, { useState } from 'react';
import { X, Upload, FileSpreadsheet, CheckCircle, AlertCircle, RotateCcw } from 'lucide-react';
import { AttendanceRecord } from '../types';
import { parseRawTextToRecords } from '../utils/dataParser';

interface ImportExportModalProps {
  onClose: () => void;
  onImportData: (newRecords: AttendanceRecord[], replaceExisting: boolean) => void;
  onResetToSampleData: () => void;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  onClose,
  onImportData,
  onResetToSampleData
}) => {
  const [pasteText, setPasteText] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [previewCount, setPreviewCount] = useState<number | null>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setPasteText(val);
    if (val.trim()) {
      const parsed = parseRawTextToRecords(val);
      setPreviewCount(parsed.length);
    } else {
      setPreviewCount(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        setPasteText(content);
        const parsed = parseRawTextToRecords(content);
        setPreviewCount(parsed.length);
      }
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    if (!pasteText.trim()) return;
    const parsed = parseRawTextToRecords(pasteText);
    if (parsed.length > 0) {
      onImportData(parsed, replaceExisting);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Upload className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold">Importar Planilla de Asistencia</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          
          <p className="text-xs text-slate-600">
            Copie y pegue directamente las celdas desde su planilla de Excel / Google Sheets o cargue un archivo <code>.csv</code> / <code>.txt</code>. La aplicación detectará automáticamente las columnas.
          </p>

          {/* File Upload Trigger */}
          <div className="flex items-center space-x-3">
            <label className="flex-1 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50 p-4 rounded-xl text-center cursor-pointer transition">
              <FileSpreadsheet className="w-6 h-6 text-indigo-600 mx-auto mb-1" />
              <span className="text-xs font-bold text-indigo-900 block">Seleccionar archivo CSV / TXT</span>
              <span className="text-[10px] text-slate-500">Delimitado por tabuladores o comas</span>
              <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileUpload} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => {
                onResetToSampleData();
                onClose();
              }}
              className="px-4 py-4 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex flex-col items-center justify-center transition cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 text-slate-500 mb-1" />
              <span>Restablecer Datos Iniciales</span>
            </button>
          </div>

          {/* Textarea Paste */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                O pegue el texto copiado de Excel aquí:
              </label>
              {previewCount !== null && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  ✅ {previewCount} filas detectadas
                </span>
              )}
            </div>
            <textarea
              rows={6}
              placeholder="FECHA   EMPRESA   LEGAJO   NOMBRE   OBJETIVO   DIMENSION..."
              value={pasteText}
              onChange={handleTextChange}
              className="w-full bg-slate-900 text-slate-100 font-mono text-[11px] p-3 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Replace vs Append */}
          <div className="flex items-center space-x-3 text-xs text-slate-700">
            <label className="flex items-center space-x-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                name="mode"
                checked={replaceExisting}
                onChange={() => setReplaceExisting(true)}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span>Reemplazar planilla actual</span>
            </label>

            <label className="flex items-center space-x-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                name="mode"
                checked={!replaceExisting}
                onChange={() => setReplaceExisting(false)}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span>Anexar a registros existentes</span>
            </label>
          </div>

          {/* Footer buttons */}
          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              disabled={!pasteText.trim()}
              onClick={handleApplyImport}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition shadow-sm cursor-pointer"
            >
              Procesar e Importar
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
