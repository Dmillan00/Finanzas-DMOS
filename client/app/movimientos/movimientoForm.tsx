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
import { DialogClose } from '@/components/ui/dialog';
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
import { format, isSameDay, startOfToday, subDays } from 'date-fns';
import { formatAmount, formatDate, formatShortDate } from '@/lib/formatos';
import { Textarea } from '@/components/ui/textarea';
import {
  Calendar1Icon,
  ChevronDownIcon,
  ChevronLeftIcon,
  XIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PRESS } from '@/lib/estilos';
import DebtNotice, { exceedsLimit } from '@/components/avisoDeuda';
import { OptionGroup, OptionList, type Option } from './grupoOpciones';

// Nombres de los 3 pasos del formulario en móvil
const STEPS = ['Importe', 'Cuenta', 'Detalles'];

// Opciones del tipo. Fuera del componente: no dependen de props ni estado
const TYPE_OPTIONS: { label: string; value: MovementType }[] = [
  { label: 'Ingreso', value: 'INGRESO' },
  { label: 'Gasto', value: 'GASTO' },
  { label: 'Transferencia', value: 'TRANSFERENCIA' },
];

// Fondo del paso 1 en móvil según el tipo (tonos oscuros). Lo pinta el propio
// <form>, que ocupa toda la pantalla del diálogo: así no hay que pasar el tipo
// al diálogo que lo envuelve.
const TYPE_BACKGROUNDS: Record<MovementType, string> = {
  GASTO: 'max-lg:bg-[#32141a]',
  INGRESO: 'max-lg:bg-[#0f2c1b]',
  TRANSFERENCIA: 'max-lg:bg-[#112a38]',
};

// Botones de tipo del paso 1 (móvil): el marcado se rellena con el color de su
// tipo, el mismo que los accesos rápidos del dashboard (rojo, verde y primary).
// hover:aria-pressed evita que el hover pise el relleno del marcado.
const TYPE_BUTTONS: Option[] = [
  {
    label: 'Ingreso',
    value: 'INGRESO',
    activeClassName:
      'aria-pressed:bg-green-400 hover:aria-pressed:bg-green-400 aria-pressed:text-primary-foreground',
  },
  {
    label: 'Gasto',
    value: 'GASTO',
    activeClassName:
      'aria-pressed:bg-red-400 hover:aria-pressed:bg-red-400 aria-pressed:text-primary-foreground',
  },
  {
    label: 'Transferir',
    value: 'TRANSFERENCIA',
    activeClassName:
      'aria-pressed:bg-primary hover:aria-pressed:bg-primary aria-pressed:text-primary-foreground',
  },
];

// Estilo común de esos botones: sin marcar, blanco muy transparente (se ve bien
// sobre los 3 fondos). Bloqueado al editar: el marcado se ve entero y el resto atenuado.
const TYPE_BUTTON_CLASS =
  'rounded-xl bg-white/10 text-foreground hover:bg-white/15 disabled:opacity-100 not-aria-pressed:disabled:opacity-40';

// Tamaño del importe según los caracteres, para que quepa en la pantalla
function amountSize(length: number) {
  if (length <= 6) return '58px';
  if (length <= 9) return '44px';
  return '34px';
}

// Form compartido: con movimiento edita, sin el crea. onSuccess cierra el dialogo.
// Móvil: pantalla completa en 3 pasos. PC (lg): todos los campos a la vez.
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

  // Cuenta, cuenta destino y categoria: un solo estado por campo, como texto
  // ('' = sin elegir). Lo leen los botones del móvil y los Select de PC, y lo
  // envían los input ocultos de abajo (así cada name sale una sola vez).
  const [accountId, setAccountId] = useState(
    movimiento ? String(movimiento.cuentaBaseId) : '',
  );
  const [destinationId, setDestinationId] = useState(
    movimiento?.cuentaDestinoId ? String(movimiento.cuentaDestinoId) : '',
  );
  const [categoryId, setCategoryId] = useState(
    movimiento?.categoria ? String(movimiento.categoria.categoriaId) : '',
  );

  // Móvil: el formulario va en 3 pasos. Los campos de los otros pasos se
  // ocultan con CSS (no se desmontan) para que lleguen al FormData. En PC (lg)
  // se ve todo a la vez.
  const [step, setStep] = useState(1);
  // Paso 2: lista con "Ver más" abierta (solo una a la vez); null = todas contraídas
  const [openList, setOpenList] = useState<
    'categoria' | 'cuenta' | 'desde' | 'hacia' | null
  >(null);
  const toggleList = (list: NonNullable<typeof openList>) =>
    setOpenList(openList === list ? null : list);
  // Cambiar de paso contrae las listas
  const goToStep = (next: number) => {
    setOpenList(null);
    setStep(next);
  };
  // Monto como texto (es el valor del input); DebtNotice lo puede ajustar
  const [amount, setAmount] = useState(movimiento?.monto ?? '');
  // Deuda elegida como texto (valor del select); 'ninguna' = sin deuda
  const defaultDebtId = movimiento?.deudaId ?? deudaInicial;
  const [selectedDebt, setSelectedDebt] = useState(
    defaultDebtId ? String(defaultDebtId) : 'ninguna',
  );
  // Nota como texto: la escriben el Input de PC y el Textarea de móvil, y la
  // envía un solo input oculto (name="nota")
  const [note, setNote] = useState(movimiento?.nota ?? '');
  // Móvil: calendario abierto (se cierra al elegir un día)
  const [dateOpen, setDateOpen] = useState(false);
  const isMobile = useIsMobile();
  // Clases de cada campo: visible en su paso, oculto en los demas (salvo en PC)
  const inStep = (stepNumber: number) =>
    step === stepNumber ? '' : 'hidden lg:flex';
  // Campos solo de móvil: visibles en su paso y nunca en PC (lg:hidden).
  // No se mezcla con inStep: su lg:flex anularía el lg:hidden.
  const mobileStep = (stepNumber: number) =>
    step === stepNumber ? 'lg:hidden' : 'hidden';

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  // Cambiar de tipo vacía lo que depende de él: la categoria (es de un tipo) y
  // la cuenta destino (solo existe en transferencia)
  const changeType = (next: MovementType) => {
    setType(next);
    setOpenList(null);
    setCategoryId('');
    if (next !== 'TRANSFERENCIA') {
      setDestinationId('');
    }
  };

  // Opciones de cuenta y categoria (solo las del tipo elegido). Valor como texto
  const categoriesOfType = categorias.filter(
    (categoria) => categoria.tipo === type,
  );

  const accountOptions = cuentas.map((cuenta) => ({
    label: cuenta.nombre,
    value: String(cuenta.cuentaId),
  }));

  // Móvil: "Hacia" no ofrece la cuenta que ya es "Desde"
  const destinationOptions = accountOptions.filter(
    (account) => account.value !== accountId,
  );

  const categoryOptions = categoriesOfType.map((categoria) => ({
    label: categoria.nombre,
    value: String(categoria.categoriaId),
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

  // "Hoy" y "Ayer" del día local (no toISOString, que de madrugada daría el anterior)
  const today = startOfToday();
  const yesterday = subDays(today, 1);

  // Par de textos segun editar o crear; luego se elige segun isPending
  const labels = movimiento
    ? { idle: 'Guardar', pending: 'Guardando...' }
    : { idle: 'Crear', pending: 'Creando...' };

  const buttonText = isPending ? labels.pending : labels.idle;

  // Título de la cabecera móvil: paso 1 fijo; luego "Tipo · importe" y,
  // en el paso 3, la categoria en vez del tipo (transferencia no tiene)
  const typeLabel = TYPE_OPTIONS.find((option) => option.value === type)?.label;
  const categoryName = categoriesOfType.find(
    (categoria) => String(categoria.categoriaId) === categoryId,
  )?.nombre;
  const amountText = Number(amount) > 0 ? formatAmount(amount) : null;
  const title =
    step === 1
      ? movimiento
        ? 'Editar movimiento'
        : 'Nuevo movimiento'
      : [step === 3 && categoryName ? categoryName : typeLabel, amountText]
          .filter(Boolean)
          .join(' · ');

  // "Siguiente" no avanza si falta algo del paso: toast con lo que falta
  const goNext = () => {
    const missing: string[] = [];

    if (step === 1 && !(Number(amount) > 0)) {
      missing.push('un importe mayor que 0');
    }

    if (step === 2) {
      if (type === 'TRANSFERENCIA') {
        if (!accountId) missing.push('la cuenta de origen');
        if (!destinationId) missing.push('la cuenta destino');
      } else {
        if (!categoryId) missing.push('una categoría');
        if (!accountId) missing.push('una cuenta');
      }
    }

    if (missing.length > 0) {
      toast.error('Falta elegir ' + missing.join(' y '));
      return;
    }

    goToStep(step + 1);
  };

  return (
    <form
      action={formAction}
      className={cn(
        'flex min-h-0 flex-1 flex-col lg:block',
        // Móvil: el fondo cambia con el tipo en el paso 1 (con transición de
        // color, sin ella si el usuario pide menos movimiento); en los demás pasos, el normal
        'max-lg:transition-colors max-lg:duration-250 max-lg:ease-(--ease-out) motion-reduce:transition-none',
        step === 1 ? TYPE_BACKGROUNDS[type] : 'max-lg:bg-popover',
      )}
      onKeyDown={(e) => {
        // Móvil: Intro en un campo de los pasos 1-2 hace lo mismo que
        // "Siguiente" en vez de enviar el formulario (envío implícito de HTML).
        if (
          e.key === 'Enter' &&
          isMobile &&
          step < 3 &&
          e.target instanceof HTMLInputElement
        ) {
          e.preventDefault();
          goNext();
        }
      }}
    >
      {/* Campos que viajan en el FormData: un solo input por name, sea cual
          sea el control (botones en móvil, Select en PC) que cambie el estado */}
      <input type="hidden" name="tipo" value={type} />
      <input type="hidden" name="cuentaBaseId" value={accountId} />
      {/* El calendario no es un input: la fecha viaja en este campo oculto */}
      <input
        type="hidden"
        name="fecha"
        value={date ? format(date, 'yyyy-MM-dd') : ''}
      />
      {/* Al editar, una nota vaciada llega como '' y se borra */}
      <input type="hidden" name="nota" value={note} />
      {type === 'TRANSFERENCIA' ? (
        <input type="hidden" name="cuentaDestinoId" value={destinationId} />
      ) : (
        <input type="hidden" name="categoriaId" value={categoryId} />
      )}

      {/* Móvil: cabecera (volver o cerrar, título, n/3) y barras de progreso.
          Cada barra es un botón que lleva a ese paso */}
      <div className="shrink-0 px-4 pt-[max(env(safe-area-inset-top),1rem)] lg:hidden">
        <div className="flex items-center gap-2">
          {step === 1 ? (
            <DialogClose
              key="close"
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11"
                  aria-label="Cerrar"
                />
              }
            >
              <XIcon />
            </DialogClose>
          ) : (
            <Button
              key="back"
              type="button"
              variant="ghost"
              className="size-11"
              aria-label="Paso anterior"
              onClick={() => goToStep(step - 1)}
            >
              <ChevronLeftIcon />
            </Button>
          )}
          <p className="min-w-0 flex-1 truncate text-base font-medium">
            {title}
          </p>
          <span className="text-sm text-muted-foreground">{step}/3</span>
        </div>
        <nav aria-label="Pasos" className="mt-2 grid grid-cols-3 gap-1.5">
          {STEPS.map((label, index) => {
            const stepNumber = index + 1;
            return (
              <button
                key={label}
                type="button"
                onClick={() => goToStep(stepNumber)}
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
      </div>

      {/* Móvil: esta zona hace scroll (cabecera y botón se quedan fijos) */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 lg:overflow-visible lg:p-0">
        <FieldGroup
          className={cn(
            'grid grid-cols-1 gap-4 lg:grid-cols-3',
            // Paso 1 en móvil: columna que llena el alto, para centrar el importe
            step === 1 && 'max-lg:flex max-lg:min-h-full max-lg:flex-col',
          )}
        >
          {/* --- Solo móvil: paso 1, tipo en botones --- */}
          <Field className={mobileStep(1)}>
            {/* Etiqueta solo para lectores de pantalla */}
            <FieldLabel id="tipo-etiqueta" className="sr-only">
              Tipo
            </FieldLabel>
            {/* Bloqueado al editar: el tipo de un movimiento es inmutable */}
            <OptionGroup
              labelId="tipo-etiqueta"
              options={TYPE_BUTTONS}
              itemClassName={TYPE_BUTTON_CLASS}
              value={type}
              disabled={movimiento !== undefined}
              onChange={(value) => changeType(value as MovementType)}
            />
          </Field>

          {/* --- Solo móvil: paso 2 --- */}
          {type === 'TRANSFERENCIA' ? (
            <>
              <Field className={mobileStep(2)}>
                <FieldLabel id="desde-etiqueta">Desde</FieldLabel>
                <OptionList
                  variant="rows"
                  labelId="desde-etiqueta"
                  options={accountOptions}
                  value={accountId}
                  open={openList === 'desde'}
                  onToggleOpen={() => toggleList('desde')}
                  scrollOnOpen
                  onChange={(value) => {
                    setOpenList(null);
                    setAccountId(value);
                    // Si ahora coincide con el destino marcado, "Hacia" se vacía
                    if (value === destinationId) {
                      setDestinationId('');
                    }
                  }}
                />
              </Field>
              <div className={cn(mobileStep(2), 'mt-3.5 mb-2.5 border-t')} />
              <Field className={mobileStep(2)}>
                <FieldLabel id="hacia-etiqueta">Hacia</FieldLabel>
                <OptionList
                  variant="rows"
                  labelId="hacia-etiqueta"
                  options={destinationOptions}
                  value={destinationId}
                  open={openList === 'hacia'}
                  onToggleOpen={() => toggleList('hacia')}
                  scrollOnOpen
                  onChange={(value) => {
                    setOpenList(null);
                    setDestinationId(value);
                  }}
                />
              </Field>
            </>
          ) : (
            <>
              <Field className={mobileStep(2)}>
                <FieldLabel id="categoria-etiqueta">Categoría</FieldLabel>
                <OptionList
                  variant="grid"
                  labelId="categoria-etiqueta"
                  options={categoryOptions}
                  value={categoryId}
                  open={openList === 'categoria'}
                  onToggleOpen={() => toggleList('categoria')}
                  onChange={(value) => {
                    setOpenList(null);
                    setCategoryId(value);
                  }}
                />
              </Field>
              {/* Línea fina: con el hueco del grid (16 px) deja unos 30 px
                  arriba y 26 abajo */}
              <div className={cn(mobileStep(2), 'mt-3.5 mb-2.5 border-t')} />
              <Field className={mobileStep(2)}>
                <FieldLabel id="cuenta-etiqueta">Cuenta</FieldLabel>
                <OptionList
                  variant="rows"
                  labelId="cuenta-etiqueta"
                  options={accountOptions}
                  value={accountId}
                  open={openList === 'cuenta'}
                  onToggleOpen={() => toggleList('cuenta')}
                  scrollOnOpen
                  onChange={(value) => {
                    setOpenList(null);
                    setAccountId(value);
                  }}
                />
              </Field>
            </>
          )}

          {/* --- Móvil y PC --- */}
          <Field className={inStep(3)}>
            <FieldLabel htmlFor="nombre">Nombre</FieldLabel>
            <Input
              id="nombre"
              name="nombre"
              type="text"
              defaultValue={movimiento?.nombre ?? ''}
              placeholder="Mercadona"
              className="max-lg:h-14 max-lg:rounded-xl"
            />
          </Field>
          {/* Móvil: el importe ocupa el hueco entre los botones de tipo y
              "Siguiente", centrado, grande y sin caja; la etiqueta solo es
              visible en PC. El input es uno solo (name="monto"). */}
          <Field
            className={cn(
              'max-lg:flex-1 max-lg:items-center max-lg:justify-center',
              inStep(1),
            )}
          >
            <FieldLabel htmlFor="monto" className="max-lg:sr-only">
              Monto
            </FieldLabel>
            <div
              className="max-lg:flex max-lg:max-w-full max-lg:items-baseline max-lg:justify-center max-lg:gap-2"
              style={
                {
                  '--amount-size': amountSize(amount.length),
                  // Ancho en caracteres (ch del propio input) para que se ajuste al texto
                  // (el punto decimal ocupa menos que un dígito)
                  '--amount-w': `${Math.max(amount.replace('.', '').length + (amount.includes('.') ? 0.4 : 0), 3.4) + 0.3}ch`,
                } as React.CSSProperties
              }
            >
              <Input
                id="monto"
                name="monto"
                type="number"
                inputMode="decimal"
                step={0.01}
                placeholder={isMobile ? '0,00' : '0,00€'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="max-lg:h-auto max-lg:w-(--amount-w) max-lg:min-w-0 max-lg:border-0! max-lg:bg-transparent! max-lg:p-0 max-lg:text-right max-lg:text-(length:--amount-size) max-lg:leading-none max-lg:font-bold max-lg:shadow-none max-lg:[appearance:textfield] max-lg:focus-visible:ring-0 max-lg:md:text-(length:--amount-size)"
              />
              <span
                aria-hidden
                className="text-(length:--amount-size) leading-none font-bold lg:hidden"
              >
                €
              </span>
            </div>
          </Field>

          {/* --- Solo PC: selects (el estado y los input ocultos son los de arriba) --- */}
          <Field className="hidden lg:flex">
            <FieldLabel htmlFor="tipo">Tipo</FieldLabel>
            {/* Bloqueado al editar: el tipo de un movimiento es inmutable */}
            <Select
              items={TYPE_OPTIONS}
              value={type}
              disabled={movimiento !== undefined}
              onValueChange={(value) => {
                if (value !== null) {
                  changeType(value);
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

          <Field className="hidden lg:flex">
            <FieldLabel htmlFor="cuentaBaseId">Cuenta</FieldLabel>
            <Select
              items={accountOptions}
              value={accountId || null}
              onValueChange={(value) => setAccountId(value ?? '')}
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
          <Field className="hidden lg:flex">
            {/* Transferencia: cuenta destino; ingreso o gasto: categoria */}
            {type === 'TRANSFERENCIA' ? (
              <>
                <FieldLabel htmlFor="cuentaDestinoId">
                  Cuenta destino
                </FieldLabel>
                <Select
                  items={accountOptions}
                  value={destinationId || null}
                  onValueChange={(value) => setDestinationId(value ?? '')}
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
                <Select
                  items={categoryOptions}
                  value={categoryId || null}
                  onValueChange={(value) => setCategoryId(value ?? '')}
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

          {/* --- Solo PC: fecha con su calendario --- */}
          <Field className="hidden lg:flex">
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
          </Field>

          {/* --- Solo móvil, paso 3: un campo con el calendario a la izquierda
              y los atajos "Hoy" y "Ayer" a la derecha. Todo type="button" --- */}
          <Field className={mobileStep(3)}>
            <FieldLabel id="fecha-etiqueta">Fecha</FieldLabel>
            <div
              role="group"
              aria-labelledby="fecha-etiqueta"
              className="flex h-14 items-center gap-1 rounded-xl border border-input bg-input/30 pr-2"
            >
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-full min-w-0 flex-1 justify-start gap-2 rounded-xl px-3 text-base font-normal"
                    >
                      <Calendar1Icon />
                      <span className="truncate">
                        {date ? formatShortDate(date) : 'Elige fecha'}
                      </span>
                      <ChevronDownIcon className="text-muted-foreground" />
                    </Button>
                  }
                />
                <PopoverContent align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(day) => {
                      // Tocar el día ya elegido da undefined: no se cambia la
                      // fecha (no se queda sin ella) y el calendario se cierra
                      if (day) {
                        setDate(day);
                      }
                      setDateOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
              {[
                { label: 'Hoy', day: today },
                { label: 'Ayer', day: yesterday },
              ].map(({ label, day }) => {
                // Marcado si la fecha elegida es ese día; con otro, ninguno
                const selected = date !== undefined && isSameDay(date, day);
                return (
                  <Button
                    key={label}
                    type="button"
                    variant="ghost"
                    aria-pressed={selected}
                    onClick={() => setDate(day)}
                    className={cn(
                      PRESS,
                      'h-11 rounded-lg px-3 text-sm',
                      selected
                        ? 'bg-primary text-primary-foreground hover:bg-primary dark:hover:bg-primary'
                        : 'bg-white/10 hover:bg-white/15 dark:hover:bg-white/15',
                    )}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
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
                <SelectTrigger
                  id="deudaId"
                  className="max-lg:h-14 max-lg:rounded-xl"
                >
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
          {/* Nota: Input en PC y Textarea de 2 líneas en móvil; los dos solo
              cambian el estado (el input oculto de arriba la envía) */}
          <Field
            className={cn(
              'hidden lg:flex',
              hasDebts ? 'lg:col-span-2' : 'lg:col-span-3',
            )}
          >
            <FieldLabel htmlFor="nota">Nota (Opcional)</FieldLabel>
            <Input
              id="nota"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <Field className={mobileStep(3)}>
            <FieldLabel htmlFor="nota-movil">Nota (Opcional)</FieldLabel>
            <Textarea
              id="nota-movil"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="field-sizing-fixed resize-none rounded-xl"
            />
          </Field>

          {/* Solo PC: el botón va en la tercera columna */}
          <Field className="hidden lg:col-start-3 lg:flex">
            <Button type="submit" disabled={isPending || exceeded}>
              {buttonText}
            </Button>
          </Field>
        </FieldGroup>
      </div>

      {/* Solo móvil: botón principal siempre abajo, a ancho completo.
          key distinta en cada uno: así React no reutiliza el botón "Siguiente"
          (type="button") como "Crear" (type="submit") al pasar al paso 3, y el
          mismo toque no puede enviar el formulario. */}
      <div className="shrink-0 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)] lg:hidden">
        {step < 3 ? (
          <Button
            key="next"
            type="button"
            className={cn(PRESS, 'h-12 w-full text-base font-bold')}
            onClick={goNext}
          >
            Siguiente
          </Button>
        ) : (
          <Button
            key="submit"
            type="submit"
            disabled={isPending || exceeded}
            className={cn(PRESS, 'h-12 w-full text-base font-bold')}
          >
            {buttonText}
          </Button>
        )}
      </div>
    </form>
  );
}
