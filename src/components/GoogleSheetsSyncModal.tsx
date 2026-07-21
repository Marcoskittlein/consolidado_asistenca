import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  X, 
  RefreshCw, 
  LogOut, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  UploadCloud, 
  DownloadCloud, 
  Plus, 
  Search,
  Check,
  FileCheck,
  ShieldAlert
} from 'lucide-react';
import { 
  initAuth, 
  googleSignIn, 
  googleLogout, 
  getAccessToken 
} from '../services/googleAuth';
import { 
  listUserSpreadsheets, 
  getSpreadsheetDetails, 
  readSheetValues, 
  parseGoogleSheetRowsToAttendanceRecords, 
  createNewGoogleSheet, 
  exportRecordsToGoogleSheet,
  DriveSpreadsheetFile,
  SheetTab,
  extractSpreadsheetId
} from '../services/googleSheetsService';
import { AttendanceRecord } from '../types';
import { User } from 'firebase/auth';

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRecords: AttendanceRecord[];
  onImportData: (newRecords: AttendanceRecord[], replaceExisting: boolean) => void;
}

export const GoogleSheetsSyncModal: React.FC<GoogleSheetsSyncModalProps> = ({
  isOpen,
  onClose,
  currentRecords,
  onImportData
}) => {
  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import');
  
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Spreadsheet Selection State
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);
  
  const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1ro3Fkvab-WvZ2K_SYmejUBqVjyn6ldQdT753sdyra0Y/edit?usp=sharing';

  const [sheetInput, setSheetInput] = useState<string>(DEFAULT_SHEET_URL);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState<string>('');
  const [spreadsheetTitle, setSpreadsheetTitle] = useState<string>('');
  
  const [availableTabs, setAvailableTabs] = useState<SheetTab[]>([]);
  const [selectedTabTitle, setSelectedTabTitle] = useState<string>('');
  const [isLoadingTabs, setIsLoadingTabs] = useState<boolean>(false);

  // Preview / Import state
  const [previewRecords, setPreviewRecords] = useState<AttendanceRecord[]>([]);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [importReplace, setImportReplace] = useState<boolean>(false);

  // Export State
  const [exportMode, setExportMode] = useState<'new' | 'existing'>('new');
  const [newSheetTitle, setNewSheetTitle] = useState<string>(
    `Auditoría Asistencia FaceID - ${new Date().toLocaleDateString('es-AR')}`
  );
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccessUrl, setExportSuccessUrl] = useState<string | null>(null);

  // Confirmation dialog for export/overwrite
  const [showConfirmExportModal, setShowConfirmExportModal] = useState<boolean>(false);

  // Status/Feedback messages
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Initialize auth state
  useEffect(() => {
    setIsAuthLoading(true);
    const unsubscribe = initAuth(
      (u, t) => {
        setUser(u);
        setToken(t);
        setIsAuthLoading(false);
        loadDriveFiles(t);
      },
      () => {
        setUser(null);
        setToken(null);
        setIsAuthLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Auto-select preloaded spreadsheet URL when opened with token
  useEffect(() => {
    if (isOpen && token && sheetInput && !selectedSpreadsheetId) {
      handleSelectSpreadsheet(sheetInput);
    }
  }, [isOpen, token, sheetInput]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsAuthLoading(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        loadDriveFiles(res.accessToken);
        setStatusMsg({ type: 'success', text: `¡Conectado exitosamente como ${res.user.displayName || res.user.email}!` });
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setAuthError(err.message || 'Error al iniciar sesión con Google.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    await googleLogout();
    setUser(null);
    setToken(null);
    setDriveFiles([]);
    setSelectedSpreadsheetId('');
    setAvailableTabs([]);
    setPreviewRecords([]);
    setStatusMsg({ type: 'info', text: 'Sesión de Google cerrada.' });
  };

  // Load files from Google Drive
  const loadDriveFiles = async (accessToken: string) => {
    setIsLoadingFiles(true);
    try {
      const files = await listUserSpreadsheets(accessToken);
      setDriveFiles(files);
    } catch (err: any) {
      console.error('Error loading drive files:', err);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  // Fetch spreadsheet tabs when spreadsheet ID changes
  const handleSelectSpreadsheet = async (idOrUrl: string) => {
    const cleanId = extractSpreadsheetId(idOrUrl);
    if (!cleanId) return;

    setSelectedSpreadsheetId(cleanId);
    setSheetInput(idOrUrl);
    setIsLoadingTabs(true);
    setAvailableTabs([]);
    setPreviewRecords([]);
    setStatusMsg(null);

    const accessToken = token || getAccessToken();
    if (!accessToken) {
      setStatusMsg({ type: 'error', text: 'Debe iniciar sesión en Google primero.' });
      setIsLoadingTabs(false);
      return;
    }

    try {
      const details = await getSpreadsheetDetails(accessToken, cleanId);
      setSpreadsheetTitle(details.title);
      setAvailableTabs(details.sheets);
      if (details.sheets.length > 0) {
        setSelectedTabTitle(details.sheets[0].title);
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'No se pudo cargar la planilla seleccionada.' });
    } finally {
      setIsLoadingTabs(false);
    }
  };

  // Load preview data
  const handleFetchPreview = async () => {
    if (!selectedSpreadsheetId || !selectedTabTitle) return;

    const accessToken = token || getAccessToken();
    if (!accessToken) return;

    setIsPreviewLoading(true);
    setStatusMsg(null);
    try {
      const rawRows = await readSheetValues(accessToken, selectedSpreadsheetId, selectedTabTitle);
      const records = parseGoogleSheetRowsToAttendanceRecords(rawRows);
      setPreviewRecords(records);

      if (records.length === 0) {
        setStatusMsg({ 
          type: 'error', 
          text: 'No se encontraron registros de fichaje válidos en esta pestaña. Asegúrese de que la primera fila contenga los encabezados (Legajo, Nombre, Fecha, etc.).' 
        });
      } else {
        setStatusMsg({ 
          type: 'success', 
          text: `Se leyeron correctamente ${records.length} fichajes de la pestaña "${selectedTabTitle}".` 
        });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Error al leer las celdas de la planilla.' });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Confirm Import
  const handleConfirmImport = () => {
    if (previewRecords.length === 0) return;
    onImportData(previewRecords, importReplace);
    onClose();
  };

  // Export Trigger: Opens confirmation modal first
  const handleTriggerExport = () => {
    if (currentRecords.length === 0) {
      setStatusMsg({ type: 'error', text: 'No hay registros para exportar.' });
      return;
    }
    setShowConfirmExportModal(true);
  };

  // Execute Export after confirmation
  const handleExecuteExport = async () => {
    setShowConfirmExportModal(false);
    const accessToken = token || getAccessToken();
    if (!accessToken) return;

    setIsExporting(true);
    setStatusMsg(null);
    setExportSuccessUrl(null);

    try {
      let targetId = selectedSpreadsheetId;
      let targetTab = selectedTabTitle || 'Asistencia y FaceID';

      if (exportMode === 'new') {
        const created = await createNewGoogleSheet(accessToken, newSheetTitle);
        targetId = created.spreadsheetId;
        setExportSuccessUrl(created.url);
      }

      await exportRecordsToGoogleSheet(accessToken, targetId, targetTab, currentRecords);

      setStatusMsg({ 
        type: 'success', 
        text: `¡Se exportaron exitosamente ${currentRecords.length} registros a Google Sheets!` 
      });

      if (!exportSuccessUrl && targetId) {
        setExportSuccessUrl(`https://docs.google.com/spreadsheets/d/${targetId}/edit`);
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Error al exportar los datos a Google Sheets.' });
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 text-white p-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-500/20 border border-emerald-500/40 p-2.5 rounded-2xl text-emerald-400">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Conexión en Vivo con Google Sheets
              </h2>
              <p className="text-xs text-slate-300">
                Sincronice datos de asistencia directamente con la nube de Google Drive
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">

          {/* User Auth Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {isAuthLoading ? (
              <div className="flex items-center space-x-2 text-xs text-slate-500">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                <span>Verificando autenticación con Google...</span>
              </div>
            ) : user ? (
              <div className="flex items-center space-x-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Google Account'} className="w-10 h-10 rounded-full border border-slate-300" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm">
                    {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{user.displayName || 'Usuario Google'}</span>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-semibold">Conectado</span>
                  </div>
                  <div className="text-[11px] text-slate-500">{user.email}</div>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-xs font-bold text-slate-800">Conecte su cuenta de Google Workspace</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Permite acceder a sus archivos de Google Drive y planillas Google Sheets.</div>
              </div>
            )}

            <div>
              {user ? (
                <button
                  onClick={handleGoogleLogout}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar</span>
                </button>
              ) : (
                /* Google Sign In Material Button */
                <button
                  onClick={handleGoogleLogin}
                  disabled={isAuthLoading}
                  className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-xs font-semibold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 transition cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>Iniciar Sesión con Google</span>
                </button>
              )}
            </div>
          </div>

          {authError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{authError}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('import')}
              className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition cursor-pointer ${
                activeTab === 'import'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <DownloadCloud className="w-4 h-4" />
              <span>Importar / Leer desde Google Sheet</span>
            </button>

            <button
              onClick={() => setActiveTab('export')}
              className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition cursor-pointer ${
                activeTab === 'export'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Exportar / Sincronizar a Google Sheet</span>
            </button>
          </div>

          {/* Feedback messages */}
          {statusMsg && (
            <div className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : statusMsg.type === 'error'
                ? 'bg-rose-50 border border-rose-200 text-rose-800'
                : 'bg-indigo-50 border border-indigo-200 text-indigo-800'
            }`}>
              {statusMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              {statusMsg.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
              {statusMsg.type === 'info' && <RefreshCw className="w-4 h-4 text-indigo-600 shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* TAB 1: IMPORT FROM GOOGLE SHEETS */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              
              {!user ? (
                <div className="bg-slate-100 p-8 rounded-2xl text-center space-y-3">
                  <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" />
                  <div className="font-bold text-slate-800 text-sm">Inicie sesión con Google para importar sus planillas</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Una vez autenticado podrá explorar sus planillas de Google Drive o pegar el enlace directo de su Google Sheet.
                  </p>
                </div>
              ) : (
                <>
                  {/* Select Spreadsheet */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">1. Seleccionar Planilla de Google Drive o pegar Enlace/ID:</label>
                    
                    {/* Paste URL or ID */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Pegue la URL completa del Google Sheet o ID (Ej: https://docs.google.com/spreadsheets/d/...)"
                        value={sheetInput}
                        onChange={(e) => {
                          setSheetInput(e.target.value);
                          handleSelectSpreadsheet(e.target.value);
                        }}
                        className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                      {sheetInput && (
                        <button
                          onClick={() => handleSelectSpreadsheet(sheetInput)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer"
                        >
                          Cargar
                        </button>
                      )}
                    </div>

                    {/* Google Drive Files List Dropdown */}
                    {driveFiles.length > 0 && (
                      <div className="pt-2">
                        <div className="text-[11px] font-semibold text-slate-500 mb-1">
                          O elija una planilla reciente de su Google Drive:
                        </div>
                        <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                          {driveFiles.map((file) => (
                            <button
                              key={file.id}
                              onClick={() => handleSelectSpreadsheet(file.id)}
                              className={`w-full text-left p-2.5 text-xs hover:bg-emerald-50 transition flex items-center justify-between cursor-pointer ${
                                selectedSpreadsheetId === file.id ? 'bg-emerald-50 text-emerald-900 font-bold' : 'text-slate-700'
                              }`}
                            >
                              <div className="flex items-center space-x-2 truncate">
                                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span className="truncate">{file.name}</span>
                              </div>
                              {file.modifiedTime && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {new Date(file.modifiedTime).toLocaleDateString('es-AR')}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Select Tab / Hoja */}
                  {selectedSpreadsheetId && (
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3 animate-fade-in">
                      <div className="text-xs font-bold text-emerald-900">
                        Planilla: <span className="underline">{spreadsheetTitle || selectedSpreadsheetId}</span>
                      </div>

                      {isLoadingTabs ? (
                        <div className="flex items-center space-x-2 text-xs text-emerald-700">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Obteniendo pestañas de la planilla...</span>
                        </div>
                      ) : availableTabs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                          <div>
                            <label className="block text-[11px] font-semibold text-emerald-800 mb-1">
                              2. Pestaña / Hoja a leer:
                            </label>
                            <select
                              value={selectedTabTitle}
                              onChange={(e) => setSelectedTabTitle(e.target.value)}
                              className="w-full bg-white border border-emerald-300 rounded-xl p-2 text-xs text-slate-800 font-medium"
                            >
                              {availableTabs.map((t) => (
                                <option key={t.sheetId} value={t.title}>
                                  {t.title}
                                </option>
                              ))}
                            </select>
                          </div>

                          <button
                            onClick={handleFetchPreview}
                            disabled={isPreviewLoading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                          >
                            {isPreviewLoading ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Search className="w-4 h-4" />
                            )}
                            <span>Vista Previa & Parsear Fichajes</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Preview results */}
                  {previewRecords.length > 0 && (
                    <div className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-white">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          Fichajes detectados para importar: <strong className="text-emerald-700">{previewRecords.length}</strong>
                        </span>
                        
                        <label className="flex items-center space-x-2 text-xs text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={importReplace}
                            onChange={(e) => setImportReplace(e.target.checked)}
                            className="rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>Reemplazar planilla actual</span>
                        </label>
                      </div>

                      {/* Mini table preview */}
                      <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl text-[11px]">
                        <table className="w-full text-left">
                          <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0">
                            <tr>
                              <th className="p-2">Fecha</th>
                              <th className="p-2">Legajo</th>
                              <th className="p-2">Nombre</th>
                              <th className="p-2">Objetivo</th>
                              <th className="p-2">Demora</th>
                              <th className="p-2">Condición</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {previewRecords.slice(0, 10).map((r) => (
                              <tr key={r.id} className="hover:bg-slate-50">
                                <td className="p-2 font-medium">{r.fecha}</td>
                                <td className="p-2 font-mono">{r.legajo}</td>
                                <td className="p-2 font-semibold">{r.nombre}</td>
                                <td className="p-2">{r.objetivo}</td>
                                <td className="p-2 font-bold text-amber-700">{r.demora}</td>
                                <td className="p-2">{r.condicionBono}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <button
                        onClick={handleConfirmImport}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer flex items-center justify-center space-x-2 shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirmar e Importar {previewRecords.length} Fichajes a la App</span>
                      </button>
                    </div>
                  )}
                </>
              )}

            </div>
          )}

          {/* TAB 2: EXPORT TO GOOGLE SHEETS */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              
              {!user ? (
                <div className="bg-slate-100 p-8 rounded-2xl text-center space-y-3">
                  <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" />
                  <div className="font-bold text-slate-800 text-sm">Inicie sesión con Google para guardar en su Drive</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Exportará los {currentRecords.length} registros y auditorías directamente a un Google Sheet en su cuenta.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  
                  {/* Export Options */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <label className="block text-xs font-bold text-slate-800">Seleccione el Destino en Google Drive:</label>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className={`p-3 rounded-xl border text-xs cursor-pointer transition ${
                        exportMode === 'new' 
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}>
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="exportMode"
                            checked={exportMode === 'new'}
                            onChange={() => setExportMode('new')}
                            className="text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="font-bold">Crear Nueva Planilla Google Sheet</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 pl-5">
                          Genera una planilla nueva en su raíz de Google Drive.
                        </p>
                      </label>

                      <label className={`p-3 rounded-xl border text-xs cursor-pointer transition ${
                        exportMode === 'existing' 
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}>
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="exportMode"
                            checked={exportMode === 'existing'}
                            onChange={() => setExportMode('existing')}
                            className="text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="font-bold">Actualizar Planilla Existente</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 pl-5">
                          Escribe los datos sobre un archivo que ya exista en su Drive.
                        </p>
                      </label>
                    </div>

                    {exportMode === 'new' ? (
                      <div className="pt-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nombre de la nueva planilla:</label>
                        <input
                          type="text"
                          value={newSheetTitle}
                          onChange={(e) => setNewSheetTitle(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                      </div>
                    ) : (
                      <div className="pt-2 space-y-2">
                        <label className="block text-[11px] font-semibold text-slate-600">ID o URL del Google Sheet destino:</label>
                        <input
                          type="text"
                          placeholder="https://docs.google.com/spreadsheets/d/..."
                          value={sheetInput}
                          onChange={(e) => {
                            setSheetInput(e.target.value);
                            handleSelectSpreadsheet(e.target.value);
                          }}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Summary of export content */}
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 space-y-1">
                    <div className="font-bold flex items-center justify-between">
                      <span>Resumen del envío:</span>
                      <span className="bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full text-[11px]">
                        {currentRecords.length} filas
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Incluye Legajos, Empleados, Horarios, Demoras, Estado de Auditoría FaceID y Motivos de Justificación.
                    </p>
                  </div>

                  <button
                    onClick={handleTriggerExport}
                    disabled={isExporting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer flex items-center justify-center space-x-2 shadow-sm"
                  >
                    {isExporting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                    <span>Guardar / Exportar Datos a Google Sheets</span>
                  </button>

                  {exportSuccessUrl && (
                    <div className="bg-emerald-100 border border-emerald-300 rounded-xl p-3 text-xs text-emerald-950 flex items-center justify-between">
                      <span className="font-bold">¡Planilla lista en Google Drive!</span>
                      <a
                        href={exportSuccessUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1 transition text-[11px]"
                      >
                        <span>Abrir en Google Sheets</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

        </div>

      </div>

      {/* Mandatory User Confirmation Dialog before writing Google Sheets data */}
      {showConfirmExportModal && (
        <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-fade-in">
            <div className="flex items-center space-x-3 text-amber-600">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Confirmar Escritura en Google Drive</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Está por enviar <strong className="text-slate-900">{currentRecords.length} registros de asistencia</strong> a su cuenta de Google Workspace. 
              {exportMode === 'new' 
                ? ` Se creará una nueva planilla denominada "${newSheetTitle}".`
                : ' Se actualizará el contenido en la planilla destino.'
              }
            </p>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowConfirmExportModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleExecuteExport}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-xs"
              >
                Sí, Guardar en Google Sheets
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
