export type VerificationStatus = 
  | 'Pendiente' 
  | 'Verificado (Correcto)' 
  | 'Error Lectura FaceID' 
  | 'Ajustado / Excepción' 
  | 'Inconsistencia / Rechazado';

export type VerificationReason =
  | 'Fichaje FaceID Válido'
  | 'Error de Lectura / Reconocimiento FaceID'
  | 'Marca Duplicada / Falso Disparo'
  | 'Ingreso Autorizado por Jefatura'
  | 'Cambio de Turno / Horario No Cargado'
  | 'Falla Técnica de Terminal / Red'
  | 'Inconsistencia en Registro'
  | 'Otro';

export type GroupableField = 
  | 'ninguno'
  | 'empresa'
  | 'objetivo'
  | 'dimension'
  | 'legajo'
  | 'nombre'
  | 'condicionBono'
  | 'estadoVerificacion'
  | 'simbolo';

export interface FilterCriteria {
  empresa: string;
  objetivo: string;
  dimension: string;
  legajo: string;
  nombre: string;
  condicionBono: string;
  estadoVerificacion: string;
  simbolo: string;
  searchQuery: string;
}

export interface AttendanceRecord {
  id: string;
  fecha: string; // e.g., "1/07/2026 6:01:10"
  empresa: string; // "UNION PATAGONICA SRL", "CBS SRL"
  legajo: string; // "205", "13184"
  nombre: string; // "SEGOVIA, ADRIANO RAIMUNDO"
  objetivo: string; // "ESCUELA PRIMARIA N° 234"
  dimension: string; // "0100179942"
  simbolo: string; // "N", "M", "D"
  horaInicioProgramada: string; // "19:00"
  rangoCompleto: string; // "19:00 a 07:00"
  horaInicioRango: string; // "19:00"
  demora: string; // "0:00", "0:01"
  demoraMinutos: number; // numeric minutes computed
  condicionBono: 'A tiempo' | 'Llegada Tarde';
  mostrar: boolean | string;
  
  // FaceID Verification & Audit Workflow fields
  estadoVerificacion: VerificationStatus;
  motivoVerificacion?: VerificationReason;
  observaciones?: string;
  descuentaBono: boolean; // if true, the late arrival incurs bonus deduction
  evaluadoPor?: string; // e.g. "Auditor de Asistencia"
  fechaEvaluacion?: string;
}

export interface DepartmentStatsData {
  dimension: string;
  objetivoName: string;
  empresa: string;
  totalRegistros: number;
  aTiempoCount: number;
  llegadaTardeCount: number;
  justificadosCount: number;
  totalDemoraMinutos: number;
  promedioDemoraMinutos: number;
  porcentajePuntualidad: number;
}

export interface EmployeeMonthlySummary {
  legajo: string;
  nombre: string;
  empresa: string;
  totalTurnos: number;
  aTiempoCount: number;
  llegadasTardeCount: number;
  justificadasCount: number;
  noJustificadasCount: number;
  totalDemoraMinutos: number;
  mantieneBono: boolean; // true if no unapproved late arrivals
  objetivosPrincipales: string[];
}

