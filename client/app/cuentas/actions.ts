'use server';

import { apiPeticiones } from '@/lib/helper';
import type { EstadoForm } from '@/lib/helper';

// Server Actions de cuentas: validan el form y llaman a la API
// Paginas que se revalidan tras cada cambio
const routes = ['/movimientos', '/cuentas', '/'];

export async function createAccount(
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const initialBalanceInput = formData.get('saldoInicial');

  if (typeof name !== 'string') {
    return { ok: false, message: 'El tipo del nombre es incorrecto' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacio' };
  }

  if (typeof initialBalanceInput !== 'string') {
    return { ok: false, message: 'El tipo del saldo inicial es incorrecto ' };
  } else if (initialBalanceInput.trim() == '') {
    return { ok: false, message: 'El saldo inicial no puede estar vacio' };
  }

  // Number() da NaN si el texto no es un numero valido
  const initialBalance = Number(initialBalanceInput);

  if (Number.isNaN(initialBalance)) {
    return { ok: false, message: 'Saldo no valido' };
  }

  // Las claves del body son las de la API, se quedan igual (en español)
  return apiPeticiones({
    route: '/cuentas',
    method: 'POST',
    body: {
      nombre: name,
      saldoInicial: initialBalance,
    },
    okMsj: 'Cuenta creada con exito',
    errorMsj: 'Error al crear la cuenta',
    revalidate: routes,
  });
}

export async function updateAccount(
  id: number,
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const initialBalanceInput = formData.get('saldoInicial');

  if (typeof name !== 'string') {
    return { ok: false, message: 'El tipo del nombre es incorrecto' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacio' };
  }

  if (typeof initialBalanceInput !== 'string') {
    return { ok: false, message: 'El tipo del saldo inicial es incorrecto ' };
  } else if (initialBalanceInput.trim() == '') {
    return { ok: false, message: 'El saldo inicial no puede estar vacio' };
  }

  const initialBalance = Number(initialBalanceInput);

  if (Number.isNaN(initialBalance)) {
    return { ok: false, message: 'Saldo no valido' };
  }

  return apiPeticiones({
    route: '/cuentas/' + id,
    method: 'PATCH',
    body: { nombre: name, saldoInicial: initialBalance },
    okMsj: 'Cuenta editada con exito',
    errorMsj: 'Error al editar la cuenta',
    revalidate: routes,
  });
}

export async function deleteAccount(id: number): Promise<EstadoForm> {
  return apiPeticiones({
    route: '/cuentas/' + id,
    method: 'DELETE',
    okMsj: 'Cuenta eliminada con exito',
    errorMsj: 'Error al eliminar la cuenta',
    revalidate: routes,
  });
}
