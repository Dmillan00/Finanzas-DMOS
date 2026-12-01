'use client';

import { useActionState } from 'react';
import { createReminder, updateReminder } from './actions';
import type { Reminder } from '@/components/props';
import SelectorFecha from '@/components/selectorFecha';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionToast } from '@/lib/clientHooks';

// Frecuencias con su texto; también las usa la lista para mostrar la de cada fila
export const FREQUENCY_OPTIONS = [
  { label: 'Una vez', value: 'UNA_VEZ' },
  { label: 'Semanal', value: 'SEMANAL' },
  { label: 'Mensual', value: 'MENSUAL' },
  { label: 'Anual', value: 'ANUAL' },
];

// Form compartido: con reminder edita, sin él crea. onSuccess cierra el dialogo
export default function RecordatorioForm({
  reminder,
  onSuccess,
}: {
  reminder?: Reminder;
  onSuccess?: () => void;
}) {
  const action = reminder
    ? updateReminder.bind(null, reminder.recordatorioId)
    : createReminder;

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  const labels = reminder
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
          <Input
            name="nombre"
            type="text"
            id="nombre"
            defaultValue={reminder?.nombre ?? ''}
            placeholder="Renovar seguro"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="mensaje">Mensaje (opcional)</FieldLabel>
          <Input
            name="mensaje"
            type="text"
            id="mensaje"
            defaultValue={reminder?.mensaje ?? ''}
            placeholder="Llamar antes de las 14:00"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="frecuencia">Frecuencia</FieldLabel>
          <Select
            defaultValue={reminder?.frecuencia ?? 'UNA_VEZ'}
            items={FREQUENCY_OPTIONS}
            name="frecuencia"
          >
            <SelectTrigger id="frecuencia" className="w-full">
              <SelectValue placeholder="Elige una frecuencia" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {FREQUENCY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="proximaFecha">Fecha</FieldLabel>
          <SelectorFecha
            id="proximaFecha"
            name="proximaFecha"
            inicialIso={reminder?.proximaFecha}
          />
        </Field>

        <Button type="submit" disabled={isPending} className={'font-bold'}>
          {isPending ? labels.pending : labels.idle}
        </Button>
      </FieldGroup>
    </form>
  );
}
