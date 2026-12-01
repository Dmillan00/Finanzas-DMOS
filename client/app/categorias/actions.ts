'use server';

import type { EstadoForm } from '@/lib/helper';
import { apiPeticiones } from '@/lib/helper';
// Server Actions de categorias: validan el form y llaman a la API
// Paginas que se revalidan tras cada cambio
const routes = ['/movimientos', '/categorias', '/'];

export async function createCategory(
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const type = formData.get('tipo');
  const limitInput = formData.get('limite');

  if (typeof name !== 'string') {
    return { ok: false, message: 'El tipo del nombre es incorrecto' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacio' };
  }

  if (typeof type !== 'string') {
    return { ok: false, message: 'El tipado no es correcto' };
  }

  // Las claves del body son las de la API, se quedan igual (en español)
  const body: { nombre: string; tipo: string; limite?: number } = {
    nombre: name,
    tipo: type,
  };

  // El limite es opcional: solo se anade al body si viene relleno
  if (typeof limitInput === 'string' && limitInput.trim() !== '') {
    const limit = Number(limitInput);

    if (isNaN(limit)) {
      return { ok: false, message: 'El limite debe ser un numero valido' };
    }

    body.limite = limit;
  }

  return apiPeticiones({
    route: '/categorias',
    method: 'POST',
    body,
    okMsj: 'Categoria creada con exito',
    errorMsj: 'Error al crear la categoria',
    revalidate: routes,
  });
}

export async function updateCategory(
  id: number,
  prevState: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const name = formData.get('nombre');
  const limitInput = formData.get('limite');

  if (typeof name !== 'string') {
    return { ok: false, message: 'El tipo del nombre es incorrecto' };
  }

  if (name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacio' };
  }

  // null = vaciar el limite (PATCH: omitir no lo toca)
  let limit: number | null = null;

  if (typeof limitInput === 'string' && limitInput.trim() !== '') {
    const parsedLimit = Number(limitInput);

    if (isNaN(parsedLimit)) {
      return { ok: false, message: 'El limite debe ser un numero valido' };
    }

    limit = parsedLimit;
  }

  return apiPeticiones({
    route: '/categorias/' + id,
    method: 'PATCH',
    body: {
      nombre: name,
      limite: limit,
    },
    okMsj: 'Categoria editada con exito',
    errorMsj: 'Error al editar la categoria',
    revalidate: routes,
  });
}

export async function deleteCategory(id: number): Promise<EstadoForm> {
  return apiPeticiones({
    route: '/categorias/' + id,
    method: 'DELETE',
    okMsj: 'Categoria eliminada con exito',
    errorMsj: 'Error al eliminar la categoria',
    revalidate: routes,
  });
}
