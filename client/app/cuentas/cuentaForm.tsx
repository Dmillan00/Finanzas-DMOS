'use client';

import { useActionState } from 'react';
import { createAccount, updateAccount } from './actions';
import type { Account } from '@/components/props';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { useActionToast } from '@/lib/clientHooks';
import { Input } from '@/components/ui/input';

// Form compartido: con cuenta edita, sin ella crea. onSuccess cierra el dialogo
export default function CuentaForm({
  cuenta,
  onSuccess,
}: {
  cuenta?: Account;
  onSuccess?: () => void;
}) {
  const action = cuenta
    ? updateAccount.bind(null, cuenta.cuentaId)
    : createAccount;

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = cuenta
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="nombre">Nombre </FieldLabel>
          <Input
            name="nombre"
            type="text"
            id="nombre"
            defaultValue={cuenta?.nombre ?? ''}
            placeholder="BBVA"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="saldoInicial">Saldo inicial</FieldLabel>
          <Input
            name="saldoInicial"
            type="number"
            step={0.01}
            id="saldoInicial"
            defaultValue={cuenta?.saldoInicial ?? 0}
          />
        </Field>

        <Button type="submit" disabled={isPending} className={'font-bold'}>
          {buttonText}
        </Button>
      </FieldGroup>
    </form>
  );
}
