'use server';

import { revalidatePath } from 'next/cache';
import { apiRequest } from '@/lib/helper';
import type { FormState } from '@/lib/helper';

// Server Actions de recordatorios: validan el form y llaman a la API.
// La campana vive en el layout, así que tras escribir se revalida el layout
// entero (revalidate: [] en apiRequest; se hace aquí).
type RequestOptions = Omit<Parameters<typeof apiRequest>[0], 'revalidate'>;

async function send(options: RequestOptions): Promise<FormState> {
  const result = await apiRequest({ ...options, revalidate: [] });

  if (result.ok) {
    revalidatePath('/', 'layout');
  }

  return result;
}

const FREQUENCIES = ['UNA_VEZ', 'SEMANAL', 'MENSUAL', 'ANUAL'];

// Body de recordatorio. Las claves son las de la API, se quedan en español
type ReminderBody = {
  nombre: string;
  mensaje: string | null;
  frecuencia: string;
  proximaFecha: string;
};

// Lee y valida los campos comunes de crear/editar recordatorio
function parseReminder(
  formData: FormData,
): { ok: false; message: string } | { ok: true; body: ReminderBody } {
  const name = formData.get('nombre');
  const message = formData.get('mensaje');
  const frequency = formData.get('frecuencia');
  const nextDate = formData.get('proximaFecha');

  if (typeof name !== 'string' || name.trim() === '') {
    return { ok: false, message: 'El nombre no puede estar vacío' };
  }

  if (typeof frequency !== 'string' || !FREQUENCIES.includes(frequency)) {
    return { ok: false, message: 'Debes elegir una frecuencia' };
  }

  if (typeof nextDate !== 'string' || nextDate === '') {
    return { ok: false, message: 'Debes elegir la fecha' };
  }

  // Mensaje vacío = sin mensaje (null: en PATCH lo vacía)
  const text = typeof message === 'string' ? message.trim() : '';

  return {
    ok: true,
    body: {
      nombre: name.trim(),
      mensaje: text === '' ? null : text,
      frecuencia: frequency,
      proximaFecha: nextDate,
    },
  };
}

export async function createReminder(
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseReminder(formData);
  if (!parsed.ok) {
    return parsed;
  }

  // En crear, null no aporta nada: se omite
  const { mensaje, ...rest } = parsed.body;
  const body = mensaje === null ? rest : { ...rest, mensaje };

  return send({
    route: '/recordatorios',
    method: 'POST',
    body,
    okMessage: 'Recordatorio creado con exito',
    errorMessage: 'Error al crear el recordatorio',
  });
}

export async function updateReminder(
  id: number,
  prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = parseReminder(formData);
  if (!parsed.ok) {
    return parsed;
  }

  return send({
    route: '/recordatorios/' + id,
    method: 'PATCH',
    body: parsed.body,
    okMessage: 'Recordatorio editado con exito',
    errorMessage: 'Error al editar el recordatorio',
  });
}

export async function deleteReminder(id: number): Promise<FormState> {
  return send({
    route: '/recordatorios/' + id,
    method: 'DELETE',
    okMessage: 'Recordatorio eliminado con exito',
    errorMessage: 'Error al eliminar el recordatorio',
  });
}

// Botón Hecho: UNA_VEZ se borra y el resto salta a su próxima fecha
export async function markReminderDone(id: number): Promise<FormState> {
  return send({
    route: '/recordatorios/' + id + '/hecho',
    method: 'POST',
    okMessage: 'Recordatorio hecho',
    errorMessage: 'Error al marcar el recordatorio',
  });
}
