'use server';

import { apiRequest } from '@/lib/helper';
import type { FormState } from '@/lib/helper';

// Server Actions de movimientos: validan el form y llaman a la API
// /pagos: el pendiente de una deuda depende de sus movimientos
const routes = ['/movimientos', '/cuentas', '/', '/pagos'];

// Body del PATCH: sin tipo (inmutable); nota y deuda aceptan null para vaciarse
type UpdateMovementBody = Omit<MovementBody, 'tipo' | 'nota' | 'deudaId'> & {
  nota?: string | null;
  deudaId?: number | null;
};

// Body del POST. Las claves son las de la API, se quedan igual (en español)
type MovementBody = {
  nombre: string;
  monto: number;
  tipo: string;
  cuentaBaseId: number;
  categoriaId?: number;
  cuentaDestinoId?: number;
  fecha?: string;
  nota?: string;
  deudaId?: number;
};

export async function createMovement(
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  // Lee cada campo del form por su atributo name. formData.get() devuelve
  // string | File | null, así que todo llega como texto (o null si no viene)
  const name = formData.get('nombre');
  // Number() convierte el texto a número; si no es válido da NaN (se valida abajo)
  const amount = Number(formData.get('monto'));
  const type = formData.get('tipo');
  // El <select> manda el id como texto: se pasa a número. Vacío ('') → 0, que falla la validación
  const baseAccountId = Number(formData.get('cuentaBaseId'));
  // Opcionales: se dejan como texto y solo se añaden al body si vienen rellenos
  const dateInput = formData.get('fecha');
  const note = formData.get('nota');
  // Solo existe uno de los dos según el tipo: categoría (ingreso/gasto) o cuenta destino (transferencia)
  const categoryIdInput = formData.get('categoriaId');
  const destinationAccountIdInput = formData.get('cuentaDestinoId');

  if (typeof name !== 'string' || typeof type !== 'string') {
    return { ok: false, message: 'Nombre y tipo deben ser strings' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (amount <= 0 || Number.isNaN(amount)) {
    return { ok: false, message: 'Error en el formato del monto' };
  }

  if (!Number.isInteger(baseAccountId) || baseAccountId < 1) {
    return { ok: false, message: 'Debes elegir una cuenta de origen' };
  }

  const body: MovementBody = {
    nombre: name,
    monto: amount,
    tipo: type,
    cuentaBaseId: baseAccountId,
  };

  if (typeof dateInput === 'string' && dateInput.length > 0) {
    const movementDate = new Date(dateInput);

    if (Number.isNaN(movementDate.getTime())) {
      return { ok: false, message: 'Error en el formato de la fecha' };
    }

    body.fecha = movementDate.toISOString();
  }

  if (typeof note === 'string' && note.length > 0) {
    body.nota = note;
  }

  if (typeof categoryIdInput === 'string' && categoryIdInput.length > 0) {
    body.categoriaId = Number(categoryIdInput);
  }

  if (
    typeof destinationAccountIdInput === 'string' &&
    destinationAccountIdInput.length > 0
  ) {
    const destinationAccountId = Number(destinationAccountIdInput);

    if (!Number.isInteger(destinationAccountId) || destinationAccountId < 1) {
      return { ok: false, message: 'Error en el formato de la cuenta destino' };
    }

    body.cuentaDestinoId = destinationAccountId;
  }

  // El select de deuda solo existe en GASTO; 'ninguna' = sin deuda
  const debtIdInput = formData.get('deudaId');
  if (
    typeof debtIdInput === 'string' &&
    debtIdInput !== 'ninguna' &&
    debtIdInput !== ''
  ) {
    body.deudaId = Number(debtIdInput);
  }

  return apiRequest({
    route: '/movimientos',
    method: 'POST',
    body,
    okMessage: 'Movimiento creado con exito',
    errorMessage: 'Error al crear el movimiento',
    revalidate: routes,
  });
}

export async function updateMovement(
  id: number,
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const name = formData.get('nombre');
  const amount = Number(formData.get('monto'));
  const baseAccountId = Number(formData.get('cuentaBaseId'));
  const dateInput = formData.get('fecha');
  const note = formData.get('nota');
  const categoryIdInput = formData.get('categoriaId');
  const destinationAccountIdInput = formData.get('cuentaDestinoId');

  if (typeof name !== 'string') {
    return { ok: false, message: 'Nombre debe ser strings' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (amount <= 0 || Number.isNaN(amount)) {
    return { ok: false, message: 'Error en el formato del monto' };
  }

  if (!Number.isInteger(baseAccountId) || baseAccountId < 1) {
    return { ok: false, message: 'Debes elegir una cuenta de origen' };
  }

  const body: UpdateMovementBody = {
    nombre: name,
    monto: amount,
    cuentaBaseId: baseAccountId,
  };

  if (typeof dateInput === 'string' && dateInput.length > 0) {
    const movementDate = new Date(dateInput);

    if (Number.isNaN(movementDate.getTime())) {
      return { ok: false, message: 'Error en el formato de la fecha' };
    }

    body.fecha = movementDate.toISOString();
  }

  // Nota vaciada = null (PATCH: omitir no la toca)
  if (typeof note === 'string') {
    if (note.length > 0) {
      body.nota = note;
    } else {
      body.nota = null;
    }
  }

  if (typeof categoryIdInput === 'string' && categoryIdInput.length > 0) {
    body.categoriaId = Number(categoryIdInput);
  }

  if (
    typeof destinationAccountIdInput === 'string' &&
    destinationAccountIdInput.length > 0
  ) {
    const destinationAccountId = Number(destinationAccountIdInput);

    if (!Number.isInteger(destinationAccountId) || destinationAccountId < 1) {
      return { ok: false, message: 'Error en el formato de la cuenta destino' };
    }

    body.cuentaDestinoId = destinationAccountId;
  }

  // Si el select de deuda está en el form: 'ninguna' desenlaza (null)
  const debtIdInput = formData.get('deudaId');
  if (typeof debtIdInput === 'string' && debtIdInput !== '') {
    body.deudaId = debtIdInput === 'ninguna' ? null : Number(debtIdInput);
  }

  return apiRequest({
    route: '/movimientos/' + id,
    method: 'PATCH',
    body,
    okMessage: 'Movimiento editado con exito',
    errorMessage: 'Error al editar el movimiento',
    revalidate: routes,
  });
}

export async function deleteMovement(id: number): Promise<FormState> {
  return apiRequest({
    route: '/movimientos/' + id,
    method: 'DELETE',
    okMessage: 'Movimiento eliminado con exito',
    errorMessage: 'Error al eliminar el movimiento',
    revalidate: routes,
  });
}
