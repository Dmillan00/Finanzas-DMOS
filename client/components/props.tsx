export type Account = {
  cuentaId: number;
  nombre: string;
  saldoInicial: string;
  saldoActual: string;
};

export type Category = {
  categoriaId: number;
  nombre: string;
  tipo: 'INGRESO' | 'GASTO';
  limite: string | null;
};

export type Movement = {
  movimientoId: number;
  nombre: string;
  monto: string;
  tipo: 'INGRESO' | 'GASTO' | 'TRANSFERENCIA';
  fecha: string;
  nota: string | null;
  cuentaBaseId: number;
  cuentaDestinoId: number | null;
  deudaId: number | null;
  categoria: { categoriaId: number; nombre: string } | null;
};

export type Dashboard = {
  periodo: { desde: string; hasta: string }; // Llega como ISO
  totales: { ingresos: string; gastos: string; queda: string };
  ultimos: LatestMovement[];
  gastosPorCategoria: { periodo: CategoryExpense[] };
};

type LatestMovement = {
  movimientoId: number;
  nombre: string;
  monto: string;
  tipo: 'INGRESO' | 'GASTO';
  categoria: { nombre: string } | null;
};

export type MovementType = 'INGRESO' | 'GASTO' | 'TRANSFERENCIA';

export type CategoryExpense = {
  categoriaId: number;
  nombre: string;
  importe: string;
  limite: string | null;
  restante: string | null;
  exceso: string | null;
  porcentaje: string | null;
};

type Periodicity = 'MENSUAL' | 'ANUAL';

export type Recurrent = {
  recurrenteId: number;
  nombre: string;
  monto: string;
  tipo: 'INGRESO' | 'GASTO';
  periodicidad: Periodicity;
  proximaFecha: string; // ISO, medianoche UTC
  esSuscripcion: boolean;
  activo: boolean;
  deudaId: number | null;
  cuentaId: number;
  categoriaId: number;
  categoria: { categoriaId: number; nombre: string };
};

export type ReminderFrequency = 'UNA_VEZ' | 'SEMANAL' | 'MENSUAL' | 'ANUAL';

export type Reminder = {
  recordatorioId: number;
  nombre: string;
  mensaje: string | null;
  frecuencia: ReminderFrequency;
  proximaFecha: string; // ISO, medianoche UTC
};

// Respuesta de GET /recordatorios/pendientes: lo que muestra la campana
export type PendingResponse = {
  recordatorios: Reminder[];
  pagos: Recurrent[];
};

export type Debt = {
  deudaId: number;
  nombre: string;
  montoTotal: string;
  nota: string | null;
  pagado: string;
  pendiente: string;
  porcentaje: string; // 0–100, calculado en el back
  saldada: boolean;
};

export type RecurrentSummary = { suscripcionesMes: string };

export type DebtSummary = {
  numDeudas: number;
  total: string;
  pagado: string;
  pendiente: string;
  porcentaje: string;
  cuotasMes: string;
};
