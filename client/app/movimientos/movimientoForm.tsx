'use client';

import { useActionState, useState } from 'react';
import { createMovement, updateMovement } from './actions';
import type {
  Account,
  Category,
  Debt,
  Movement,
  MovementType,
} from '@/components/props';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActionToast, useIsMobile } from '@/lib/clientHooks';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { formatDate } from '@/lib/formatos';
import { Calendar1Icon } from 'lucide-react';
import { cn } from '@/lib/utils';
import DebtNotice, { exceedsLimit } from '@/components/avisoDeuda';

// Nombres de los 3 pasos del formulario en móvil
const STEPS = ['Importe', 'Cuenta', 'Detalles'];

// Opciones del select de tipo. Fuera del componente: no dependen de props ni estado
const TYPE_OPTIONS = [
  { label: 'Ingreso', value: 'INGRESO' },
  { label: 'Gasto', value: 'GASTO' },
  { label: 'Transferencia', value: 'TRANSFERENCIA' },
];

// Form compartido: con movimiento edita, sin el crea. onSuccess cierra el dialogo
export default function MovimientoForm({
  cuentas,
  categorias,
  movimiento,
  onSuccess,
  tipoInicial,
  deudas = [],
  deudaInicial,
}: {
  cuentas: Account[];
  categorias: Category[];
  movimiento?: Movement;
  tipoInicial?: MovementType;
  onSuccess?: () => void;
  deudas?: Debt[];
  deudaInicial?: number;
}) {
  const action = movimiento
    ? updateMovement.bind(null, movimiento.movimientoId)
    : createMovement;

  const [state, formAction, isPending] = useActionState(action, {
    ok: false,
    message: '',
  });

  // Fecha elegida: la del movimiento al editar, hoy al crear
  const [date, setDate] = useState<Date | undefined>(() =>
    movimiento ? new Date(movimiento.fecha) : new Date(),
  );

  // Tipo elegido: define las categorias, la cuenta destino y si hay deuda
  const [type, setType] = useState<MovementType>(
    movimiento?.tipo ?? tipoInicial ?? 'GASTO',
  );

  // Móvil: el formulario va en 3 pasos. Los campos de los otros pasos se
  // ocultan con CSS (no se desmontan) para que lleguen al FormData. En PC (lg)
  // se ve todo a la vez.
  const [step, setStep] = useState(1);
  // Monto como texto (es el valor del input); DebtNotice lo puede ajustar
  const [amount, setAmount] = useState(movimiento?.monto ?? '');
  // Deuda elegida como texto (valor del select); 'ninguna' = sin deuda
  const defaultDebtId = movimiento?.deudaId ?? deudaInicial;
  const [selectedDebt, setSelectedDebt] = useState(
    defaultDebtId ? String(defaultDebtId) : 'ninguna',
  );
  const isMobile = useIsMobile();
  // Clases de cada campo: visible en su paso, oculto en los demas (salvo en PC)
  const inStep = (stepNumber: number) =>
    step === stepNumber ? '' : 'hidden lg:flex';

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  // Opciones de los selects de cuenta y categoria (solo las del tipo elegido)
  const categoriesOfType = categorias.filter(
    (categoria) => categoria.tipo === type,
  );

  const accountOptions = cuentas.map((cuenta) => ({
    label: cuenta.nombre,
    value: cuenta.cuentaId,
  }));

  const categoryOptions = categoriesOfType.map((categoria) => ({
    label: categoria.nombre,
    value: categoria.categoriaId,
  }));

  // Solo un GASTO puede pagar una deuda; 'ninguna' = sin deuda.
  // Las saldadas no se ofrecen, salvo la que ya tenga este movimiento.
  const eligibleDebts = deudas.filter(
    (deuda) => !deuda.saldada || deuda.deudaId === movimiento?.deudaId,
  );
  const hasDebts = type === 'GASTO' && eligibleDebts.length > 0;
  const debtOptions = [
    { label: 'Sin deuda', value: 'ninguna' },
    ...eligibleDebts.map((deuda) => ({
      label: deuda.nombre,
      value: String(deuda.deudaId),
    })),
  ];

  // Lo que se puede pagar como máximo: el pendiente, más el importe antiguo
  // si se edita un pago de esa misma deuda (se sustituye)
  const chosenDebt = hasDebts
    ? deudas.find((deuda) => String(deuda.deudaId) === selectedDebt)
    : undefined;
  const maxAmount = chosenDebt
    ? Number(chosenDebt.pendiente) +
      (movimiento?.deudaId === chosenDebt.deudaId
        ? Number(movimiento.monto)
        : 0)
    : null;
  // Si el monto supera lo que se puede pagar, se bloquea el boton de enviar
  const exceeded = exceedsLimit(amount, maxAmount);

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = movimiento
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        // Móvil: Intro en un campo de los pasos 1-2 pasa al siguiente paso
        // en vez de enviar el formulario (envío implícito de HTML).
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
      <FieldGroup className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Field className={inStep(3)}>
          <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
          <Input
            id="nombre"
            name="nombre"
            type="text"
            defaultValue={movimiento?.nombre ?? ''}
            placeholder="Mercadona"
          />
        </Field>
        <Field className={inStep(1)}>
          <FieldLabel htmlFor="monto">Monto</FieldLabel>
          <Input
            id="monto"
            name="monto"
            type="number"
            step={0.01}
            placeholder="0,00€"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field className={cn('order-first lg:order-0', inStep(1))}>
          <FieldLabel htmlFor="tipo">Tipo</FieldLabel>
          {/* Bloqueado al editar: el tipo de un movimiento es inmutable */}
          <Select
            items={TYPE_OPTIONS}
            name="tipo"
            value={type}
            disabled={movimiento !== undefined}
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
        </Field>

        <Field className={inStep(2)}>
          <FieldLabel htmlFor="cuentaBaseId">Cuenta</FieldLabel>
          <Select
            items={accountOptions}
            name="cuentaBaseId"
            defaultValue={movimiento?.cuentaBaseId ?? null}
          >
            <SelectTrigger id="cuentaBaseId">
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
          {/* Transferencia: cuenta destino; ingreso o gasto: categoria */}
          {type === 'TRANSFERENCIA' ? (
            <>
              <FieldLabel htmlFor="cuentaDestinoId">Cuenta destino</FieldLabel>
              <Select
                items={accountOptions}
                name="cuentaDestinoId"
                defaultValue={movimiento?.cuentaDestinoId ?? null}
              >
                <SelectTrigger id="cuentaDestinoId">
                  <SelectValue placeholder="Elige una cuenta destino" />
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
            </>
          ) : (
            <>
              <FieldLabel htmlFor="categoriaId">Categoría</FieldLabel>
              {/* key={type}: al cambiar de tipo se reinicia el select */}
              <Select
                items={categoryOptions}
                key={type}
                name="categoriaId"
                defaultValue={movimiento?.categoria?.categoriaId ?? null}
              >
                <SelectTrigger id="categoriaId">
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
            </>
          )}
        </Field>
        <Field className={inStep(3)}>
          <FieldLabel htmlFor="fecha">Fecha (Opcional)</FieldLabel>
          <Popover>
            <PopoverTrigger
              id="fecha"
              render={
                <Button
                  className="w-full justify-start"
                  type="button"
                  variant={'outline'}
                >
                  <Calendar1Icon />
                  {date ? formatDate(date.toISOString()) : 'Elige fecha'}
                </Button>
              }
            />
            <PopoverContent>
              <Calendar mode="single" selected={date} onSelect={setDate} />
            </PopoverContent>
          </Popover>
          {/* El calendario no es un input: la fecha viaja en este campo oculto */}
          <Input
            type="hidden"
            name="fecha"
            value={date ? format(date, 'yyyy-MM-dd') : ''}
          />
        </Field>
        {hasDebts && (
          <Field className={inStep(3)}>
            <FieldLabel htmlFor="deudaId">Deuda (Opcional)</FieldLabel>
            <Select
              items={debtOptions}
              name="deudaId"
              value={selectedDebt}
              onValueChange={(value) => {
                if (value !== null) {
                  setSelectedDebt(value);
                }
              }}
            >
              <SelectTrigger id="deudaId">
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
            <DebtNotice
              amount={amount}
              pending={maxAmount}
              onAdjust={setAmount}
            />
          </Field>
        )}
        <Field
          className={cn(
            hasDebts ? 'lg:col-span-2' : 'lg:col-span-3',
            inStep(3),
          )}
        >
          <FieldLabel htmlFor="nota">Nota (Opcional)</FieldLabel>
          <Input
            id="nota"
            name="nota"
            type="text"
            defaultValue={movimiento?.nota ?? ''}
          />
        </Field>
        <Field className={cn('lg:col-start-3', inStep(3))}>
          <Button
            type="submit"
            disabled={isPending || exceeded}
            className="mt-2 h-12 text-base font-bold lg:mt-0 lg:h-9 lg:text-sm"
          >
            {buttonText}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
