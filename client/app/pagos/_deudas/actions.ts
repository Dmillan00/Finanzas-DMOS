'use server';

import { apiPeticiones } from '@/lib/helper';
import type { EstadoForm } from '@/lib/helper';

// Server Actions de deudas: validan el form y llaman a la API
// Una deuda toca movimientos, saldos, dashboard y la propia pagina de pagos
const routes = ['/pagos', '/movimientos', '/cuentas', '/'];

export async function createDebt(
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const totalAmount = Number(formData.get('montoTotal'));
  const note = formData.get('nota');

  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (Number.isNaN(totalAmount) || totalAmount <= 0) {
    return { ok: false, message: 'Error en el formato del importe total' };
  }

  // Las claves del body son las de la API, se quedan igual (en español)
  const body: { nombre: string; montoTotal: number; nota?: string } = {
    nombre: name,
    montoTotal: totalAmount,
  };

  if (typeof note === 'string' && note.length > 0) {
    body.nota = note;
  }

  return apiPeticiones({
    route: '/deudas',
    method: 'POST',
    body,
    okMsj: 'Deuda creada con exito',
    errorMsj: 'Error al crear la deuda',
    revalidate: routes,
  });
}

export async function updateDebt(
  id: number,
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const totalAmount = Number(formData.get('montoTotal'));
  const note = formData.get('nota');

  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (Number.isNaN(totalAmount) || totalAmount <= 0) {
    return { ok: false, message: 'Error en el formato del importe total' };
  }

  return apiPeticiones({
    route: '/deudas/' + id,
    method: 'PATCH',
    // Nota vaciada = null, como en movimientos
    body: {
      nombre: name,
      montoTotal: totalAmount,
      nota: typeof note === 'string' && note.length > 0 ? note : null,
    },
    okMsj: 'Deuda editada con exito',
    errorMsj: 'Error al editar la deuda',
    revalidate: routes,
  });
}

export async function deleteDebt(id: number): Promise<EstadoForm> {
  return apiPeticiones({
    route: '/deudas/' + id,
    method: 'DELETE',
    okMsj: 'Deuda eliminada con exito',
    errorMsj: 'Error al eliminar la deuda',
    revalidate: routes,
  });
}
