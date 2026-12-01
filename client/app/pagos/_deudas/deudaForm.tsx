'use client';

import { useActionState } from 'react';
import { createDebt, updateDebt } from './actions';
import type { Deuda } from '@/components/props';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useActionToast } from '@/lib/clientHooks';

// Form compartido: con deuda edita, sin ella crea. onSuccess cierra el dialogo
export default function DeudaForm({
  deuda,
  onSuccess,
}: {
  deuda?: Deuda;
  onSuccess?: () => void;
}) {
  const action = deuda ? updateDebt.bind(null, deuda.deudaId) : createDebt;

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = deuda
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
          <Input
            id="nombre"
            name="nombre"
            type="text"
            defaultValue={deuda?.nombre ?? ''}
            placeholder="Préstamo coche"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="montoTotal">Importe total</FieldLabel>
          <Input
            id="montoTotal"
            name="montoTotal"
            type="number"
            step={0.01}
            placeholder="0,00€"
            defaultValue={deuda?.montoTotal ?? ''}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="nota">Nota (Opcional)</FieldLabel>
          <Input
            id="nota"
            name="nota"
            type="text"
            defaultValue={deuda?.nota ?? ''}
          />
        </Field>
        <Button type="submit" disabled={isPending} className="font-bold">
          {buttonText}
        </Button>
      </FieldGroup>
    </form>
  );
}
