'use server';

import { apiRequest } from '@/lib/helper';
import type { FormState } from '@/lib/helper';

// Server Actions de recurrentes: validan el form y llaman a la API
// Pagar o pausar toca movimientos, saldos, dashboard y deudas
const routes = ['/pagos', '/movimientos', '/cuentas', '/'];

// Body de recurrente. Las claves son las de la API, se quedan igual (en español)
type RecurrentBody = {
  nombre: string;
  monto: number;
  tipo?: string;
  periodicidad: string;
  proximaFecha: string;
  esSuscripcion: boolean;
  cuentaId: number;
  categoriaId: number;
  deudaId?: number | null;
};

// Lee y valida los campos comunes de crear/editar recurrente
function parseRecurrent(
  formData: FormData,
): { ok: false; message: string } | { ok: true; body: RecurrentBody } {
  const name = formData.get('nombre');
  const amount = Number(formData.get('monto'));
  const periodicity = formData.get('periodicidad');
  const nextDate = formData.get('proximaFecha');
  const isSubscription = formData.get('esSuscripcion') === 'true';
  const accountId = Number(formData.get('cuentaId'));
  const categoryId = Number(formData.get('categoriaId'));
  const debtIdInput = formData.get('deudaId');

  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (Number.isNaN(amount) || amount <= 0) {
    return { ok: false, message: 'Error en el formato del monto' };
  }

  if (typeof periodicity !== 'string' || periodicity === '') {
    return { ok: false, message: 'Debes elegir una periodicidad' };
  }

  if (typeof nextDate !== 'string' || nextDate === '') {
    return { ok: false, message: 'Debes elegir la próxima fecha' };
  }

  if (!Number.isInteger(accountId) || accountId < 1) {
    return { ok: false, message: 'Debes elegir una cuenta' };
  }

  if (!Number.isInteger(categoryId) || categoryId < 1) {
    return { ok: false, message: 'Debes elegir una categoría' };
  }

  const body: RecurrentBody = {
    nombre: name,
    monto: amount,
    periodicidad: periodicity,
    proximaFecha: nextDate,
    esSuscripcion: isSubscription,
    cuentaId: accountId,
    categoriaId: categoryId,
  };

  // El select de deuda solo existe en GASTO; 'ninguna' = sin deuda
  if (typeof debtIdInput === 'string') {
    body.deudaId = debtIdInput === 'ninguna' ? null : Number(debtIdInput);
  }

  return { ok: true, body };
}

export async function createRecurrent(
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const type = formData.get('tipo');
  if (typeof type !== 'string') {
    return { ok: false, message: 'Debes elegir un tipo' };
  }

  const parsed = parseRecurrent(formData);
  if (!parsed.ok) {
    return parsed;
  }

  // En crear, null no aporta nada: se omite
  const body = { ...parsed.body, tipo: type };
  if (body.deudaId === null) {
    delete body.deudaId;
  }

  return apiRequest({
    route: '/recurrentes',
    method: 'POST',
    body,
    okMessage: 'Recurrente creado con exito',
    errorMessage: 'Error al crear el recurrente',
    revalidate: routes,
  });
}

export async function updateRecurrent(
  id: number,
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseRecurrent(formData);
  if (!parsed.ok) {
    return parsed;
  }

  return apiRequest({
    route: '/recurrentes/' + id,
    method: 'PATCH',
    body: parsed.body,
    okMessage: 'Recurrente editado con exito',
    errorMessage: 'Error al editar el recurrente',
    revalidate: routes,
  });
}

export async function deleteRecurrent(id: number): Promise<FormState> {
  return apiRequest({
    route: '/recurrentes/' + id,
    method: 'DELETE',
    okMessage: 'Recurrente eliminado con exito',
    errorMessage: 'Error al eliminar el recurrente',
    revalidate: routes,
  });
}

// Botón Pagar/Cobrar: el monto es editable (nómina variable)
export async function registerRecurrentPayment(
  id: number,
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const amount = Number(formData.get('monto'));

  if (Number.isNaN(amount) || amount <= 0) {
    return { ok: false, message: 'Error en el formato del monto' };
  }

  return apiRequest({
    route: '/recurrentes/' + id + '/registrarPago',
    method: 'POST',
    body: { monto: amount },
    okMessage: 'Pago registrado',
    errorMessage: 'Error al registrar el pago',
    revalidate: routes,
  });
}

// Pausar y reactivar son un PATCH con activo (el back no tiene metodo propio)
export async function pauseRecurrent(id: number): Promise<FormState> {
  return apiRequest({
    route: '/recurrentes/' + id,
    method: 'PATCH',
    body: { activo: false },
    okMessage: 'Recurrente pausado',
    errorMessage: 'Error al pausar el recurrente',
    revalidate: routes,
  });
}

// Reactivar pide la próxima fecha: la guardada puede haberse quedado atrás
export async function reactivateRecurrent(
  id: number,
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const nextDate = formData.get('proximaFecha');

  if (typeof nextDate !== 'string' || nextDate === '') {
    return { ok: false, message: 'Debes elegir la próxima fecha' };
  }

  return apiRequest({
    route: '/recurrentes/' + id,
    method: 'PATCH',
    body: { activo: true, proximaFecha: nextDate },
    okMessage: 'Recurrente reactivado',
    errorMessage: 'Error al reactivar el recurrente',
    revalidate: routes,
  });
}
