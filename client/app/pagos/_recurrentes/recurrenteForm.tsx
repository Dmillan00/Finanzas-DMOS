'use client';

import { useActionState, useState } from 'react';
import { createRecurrent, updateRecurrent } from './actions';
import type { Category, Account, Debt, Recurrent } from '@/components/props';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionToast, useIsMobile } from '@/lib/clientHooks';
import SelectorFecha from '@/components/selectorFecha';
import { cn } from '@/lib/utils';

// Móvil: 3 pasos, como el formulario de movimiento
const STEPS = ['Importe', 'Cuenta', 'Detalles'];

const TYPE_OPTIONS = [
  { label: 'Gasto', value: 'GASTO' },
  { label: 'Ingreso', value: 'INGRESO' },
];

const PERIODICITY_OPTIONS = [
  { label: 'Mensual', value: 'MENSUAL' },
  { label: 'Anual', value: 'ANUAL' },
];

// Form compartido: con recurrente edita, sin el crea. onSuccess cierra el dialogo
export default function RecurrenteForm({
  cuentas,
  categorias,
  deudas,
  recurrente,
  onSuccess,
}: {
  cuentas: Account[];
  categorias: Category[];
  deudas: Debt[];
  recurrente?: Recurrent;
  onSuccess?: () => void;
}) {
  const action = recurrente
    ? updateRecurrent.bind(null, recurrente.recurrenteId)
    : createRecurrent;

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  // Tipo elegido: define las categorias y si se ofrece la deuda (solo GASTO)
  const [type, setType] = useState<string>(recurrente?.tipo ?? 'GASTO');
  // Móvil: los campos de otros pasos se ocultan con CSS (no se desmontan)
  // para que lleguen al FormData. En PC (lg) se ve todo a la vez.
  const [step, setStep] = useState(1);
  const isMobile = useIsMobile();
  // Clases de cada campo: visible en su paso, oculto en los demas (salvo en PC)
  const inStep = (stepNumber: number) =>
    step === stepNumber ? '' : 'hidden lg:flex';

  // El checkbox no viaja en el FormData: se manda con un input oculto
  const [isSubscription, setIsSubscription] = useState(
    recurrente?.esSuscripcion ?? false,
  );

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  const accountOptions = cuentas.map((cuenta) => ({
    label: cuenta.nombre,
    value: cuenta.cuentaId,
  }));

  // Solo las categorias del tipo elegido
  const categoryOptions = categorias
    .filter((categoria) => categoria.tipo === type)
    .map((categoria) => ({
      label: categoria.nombre,
      value: categoria.categoriaId,
    }));

  // 'ninguna' = sin deuda (en editar, desenlaza)
  const debtOptions = [
    { label: 'Sin deuda', value: 'ninguna' },
    // Las saldadas no se ofrecen, salvo la que ya tenga enlazada
    ...deudas
      .filter(
        (deuda) => !deuda.saldada || deuda.deudaId === recurrente?.deudaId,
      )
      .map((deuda) => ({
        label: deuda.nombre,
        value: String(deuda.deudaId),
      })),
  ];

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = recurrente
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        // Móvil: Intro en los pasos 1-2 pasa al siguiente paso en vez de enviar
        if (
          e.key === 'Enter' &&
          isMobile &&
          step < 3 &&
          e.target instanceof HTMLInputElement
        ) {
          e.preventDefault();
          setStep(step + 1);
        }
      }}
    >
      {/* Móvil: pasos. Cada trozo es un botón que lleva a ese paso */}
      <nav
        aria-label="Pasos"
        className="mb-5 grid grid-cols-3 gap-1.5 lg:hidden"
      >
        {STEPS.map((label, index) => {
          const stepNumber = index + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(stepNumber)}
              aria-current={step === stepNumber ? 'step' : undefined}
              className="flex min-h-11 flex-col justify-center gap-1.5 text-left"
            >
              <span
                className={cn(
                  'h-1 w-full rounded-full',
                  stepNumber <= step ? 'bg-primary' : 'bg-muted',
                )}
              />
              <span
                className={cn(
                  'text-xs',
                  step === stepNumber
                    ? 'text-foreground'
                    : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
      <FieldGroup className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Field className={inStep(3)}>
          <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
          <Input
            id="nombre"
            name="nombre"
            type="text"
            defaultValue={recurrente?.nombre ?? ''}
            placeholder="Netflix"
          />
        </Field>
        <Field className={inStep(1)}>
          <FieldLabel htmlFor="monto">Importe</FieldLabel>
          <Input
            id="monto"
            name="monto"
            type="number"
            step={0.01}
            placeholder="0,00€"
            defaultValue={recurrente?.monto ?? ''}
          />
        </Field>

        <Field className={inStep(1)}>
          <FieldLabel htmlFor="tipo">Tipo</FieldLabel>
          {/* Al editar solo se muestra: el tipo no se cambia */}
          {recurrente ? (
            <p className="text-sm text-muted-foreground">
              {recurrente.tipo === 'GASTO' ? 'Gasto' : 'Ingreso'}
            </p>
          ) : (
            <Select
              items={TYPE_OPTIONS}
              name="tipo"
              value={type}
              onValueChange={(value) => {
                if (value !== null) {
                  setType(value);
                }
              }}
            >
              <SelectTrigger className="w-full" id="tipo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {TYPE_OPTIONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field className={inStep(2)}>
          <FieldLabel htmlFor="periodicidad">Periodicidad</FieldLabel>
          <Select
            items={PERIODICITY_OPTIONS}
            name="periodicidad"
            defaultValue={recurrente?.periodicidad ?? 'MENSUAL'}
          >
            <SelectTrigger className="w-full" id="periodicidad">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PERIODICITY_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field className={inStep(2)}>
          <FieldLabel htmlFor="cuentaId">Cuenta</FieldLabel>
          <Select
            items={accountOptions}
            name="cuentaId"
            defaultValue={recurrente?.cuentaId ?? null}
          >
            <SelectTrigger className="w-full" id="cuentaId">
              <SelectValue placeholder="Elige una cuenta" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {accountOptions.map((account) => (
                  <SelectItem key={account.value} value={account.value}>
                    {account.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field className={inStep(2)}>
          <FieldLabel htmlFor="categoriaId">Categoría</FieldLabel>
          {/* key={type}: al cambiar de tipo se reinicia el select */}
          <Select
            items={categoryOptions}
            key={type}
            name="categoriaId"
            defaultValue={recurrente?.categoriaId ?? null}
          >
            <SelectTrigger className="w-full" id="categoriaId">
              <SelectValue placeholder="Elige una categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {categoryOptions.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field className={inStep(3)}>
          <FieldLabel htmlFor="proximaFecha">Próximo pago</FieldLabel>
          <SelectorFecha
            id="proximaFecha"
            name="proximaFecha"
            inicialIso={recurrente?.proximaFecha}
          />
        </Field>
        {type === 'GASTO' && (
          <Field className={inStep(3)}>
            <FieldLabel htmlFor="deudaId">Deuda (Opcional)</FieldLabel>
            <Select
              items={debtOptions}
              name="deudaId"
              defaultValue={
                recurrente?.deudaId ? String(recurrente.deudaId) : 'ninguna'
              }
            >
              <SelectTrigger className="w-full" id="deudaId">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {debtOptions.map((debt) => (
                    <SelectItem key={debt.value} value={debt.value}>
                      {debt.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field
          orientation="horizontal"
          className={cn('lg:col-span-2', inStep(3))}
        >
          <Checkbox
            id="esSuscripcion"
            checked={isSubscription}
            onCheckedChange={(checked) => setIsSubscription(checked === true)}
          />
          <FieldLabel htmlFor="esSuscripcion">Es una suscripción</FieldLabel>
          <input
            type="hidden"
            name="esSuscripcion"
            value={String(isSubscription)}
          />
        </Field>

        <Button
          type="submit"
          disabled={isPending}
          className={cn(
            'mt-2 h-12 text-base font-bold lg:col-span-2 lg:mt-0 lg:h-9 lg:text-sm',
            inStep(3),
          )}
        >
          {buttonText}
        </Button>
      </FieldGroup>
    </form>
  );
}
