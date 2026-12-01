'use client';

import { useActionState, useState, useTransition } from 'react';
import type { Category, Account, Debt, Recurrent } from '@/components/props';
import { MoreVertical, Pause, Pencil, Play, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useActionToast } from '@/lib/clientHooks';
import { MOBILE_PANEL, MOBILE_PANEL_WIDE } from '@/lib/estilos';
import {
  deleteRecurrent,
  registerRecurrentPayment,
  pauseRecurrent,
  reactivateRecurrent,
} from './actions';
import RecurrenteForm from './recurrenteForm';
import DebtNotice, { exceedsLimit } from '@/components/avisoDeuda';
import SelectorFecha from '@/components/selectorFecha';

// Pagar/Cobrar: el importe viene precargado pero se puede cambiar
// debtPending: lo que queda de su deuda (null si no tiene)
function PaymentForm({
  recurrente,
  debtPending,
  onSuccess,
}: {
  recurrente: Recurrent;
  debtPending: number | null;
  onSuccess: () => void;
}) {
  // Monto como texto (valor del input); DebtNotice lo puede ajustar
  const [amount, setAmount] = useState(recurrente.monto);
  const exceeded = exceedsLimit(amount, debtPending);

  const [state, formAction, isPending] = useActionState(
    registerRecurrentPayment.bind(null, recurrente.recurrenteId),
    { ok: false, message: '' },
  );

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  const verb = recurrente.tipo === 'INGRESO' ? 'Cobrar' : 'Pagar';

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="monto">Importe</FieldLabel>
          <Input
            id="monto"
            name="monto"
            type="number"
            step={0.01}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <DebtNotice
          amount={amount}
          pending={debtPending}
          onAdjust={setAmount}
        />
        <Button
          type="submit"
          disabled={isPending || exceeded}
          className="font-bold"
        >
          {isPending ? 'Guardando...' : verb}
        </Button>
      </FieldGroup>
    </form>
  );
}

// Reactivar pide la próxima fecha: puede haberse quedado atrás
function ReactivateForm({
  recurrente,
  onSuccess,
}: {
  recurrente: Recurrent;
  onSuccess: () => void;
}) {
  const [state, formAction, isPending] = useActionState(
    reactivateRecurrent.bind(null, recurrente.recurrenteId),
    { ok: false, message: '' },
  );

  // Toast con el resultado de la action; si fue bien, llama a onSuccess
  useActionToast(state, onSuccess);

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="proximaFecha">Próximo pago</FieldLabel>
          <SelectorFecha
            id="proximaFecha"
            name="proximaFecha"
            inicialIso={recurrente.proximaFecha}
          />
        </Field>
        <Button type="submit" disabled={isPending} className="font-bold">
          {isPending ? 'Guardando...' : 'Reactivar'}
        </Button>
      </FieldGroup>
    </form>
  );
}

// Acciones de cada recurrente: pagar/cobrar, reactivar, pausar, editar y borrar.
// Guarda el estado de abierto de los 4 dialogos
export default function AccionesRecurrente({
  recurrente,
  cuentas,
  categorias,
  deudas,
}: {
  recurrente: Recurrent;
  cuentas: Account[];
  categorias: Category[];
  deudas: Debt[];
}) {
  const [payOpen, setPayOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const verb = recurrente.tipo === 'INGRESO' ? 'Cobrar' : 'Pagar';

  // Deuda enlazada (si tiene): limita el pago y decide si se puede reactivar
  const debt = deudas.find((d) => d.deudaId === recurrente.deudaId);
  const debtPending = debt ? Number(debt.pendiente) : null;

  const pause = () => {
    startTransition(async () => {
      const result = await pauseRecurrent(recurrente.recurrenteId);
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  };

  // Borra y cierra el dialogo solo si la API responde bien; si no, toast de error
  const confirmDelete = () => {
    startTransition(async () => {
      const result = await deleteRecurrent(recurrente.recurrenteId);
      if (result.ok) {
        toast.success(result.message);
        setDeleteOpen(false);
      } else {
        toast.error(result.message);
      }
    });
  };

  return (
    <>
      {/* Móvil: segunda línea de la fila (botón ancho + ⋮); PC: en línea */}
      <div className="flex w-full items-center gap-2 lg:w-auto">
        {/* Acción principal: Pagar/Cobrar si está activo, Reactivar si no
            (salvo que su deuda ya esté saldada) */}
        {recurrente.activo ? (
          <Button
            variant={'outline'}
            size="sm"
            className="flex-1 border-primary/50 text-primary lg:flex-none"
            onClick={() => setPayOpen(true)}
          >
            {verb}
          </Button>
        ) : debt?.saldada ? null : (
          <Button
            variant={'outline'}
            size="sm"
            className="flex-1 lg:flex-none"
            onClick={() => setReactivateOpen(true)}
          >
            <Play />
            Reactivar
          </Button>
        )}

        {/* PC: iconos */}
        <div className="hidden lg:flex">
          {recurrente.activo && (
            <Button
              variant={'ghost'}
              className={'text-muted-foreground'}
              size="icon-sm"
              aria-label="Pausar"
              title="Pausar"
              disabled={isPending}
              onClick={pause}
            >
              <Pause />
            </Button>
          )}
          <Button
            variant={'ghost'}
            className={'text-muted-foreground'}
            size="icon-sm"
            aria-label="Editar"
            onClick={() => setEditOpen(true)}
          >
            <Pencil />
          </Button>
          <Button
            variant={'ghost'}
            className={'text-muted-foreground hover:text-destructive'}
            size="icon-sm"
            aria-label="Borrar"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash />
          </Button>
        </div>

        {/* Móvil: menú ⋯ */}
        <div className="ml-auto lg:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant={'ghost'}
                  className={'text-muted-foreground'}
                  size="icon-sm"
                  aria-label="Opciones"
                >
                  <MoreVertical />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              {recurrente.activo && (
                <DropdownMenuItem onClick={pause} disabled={isPending}>
                  <Pause />
                  Pausar
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash />
                Borrar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Diálogos: fuera del menú para que no se desmonten al cerrarlo */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className={MOBILE_PANEL}>
          <DialogHeader>
            <DialogTitle>
              {verb}: <span className="text-primary">{recurrente.nombre}</span>
            </DialogTitle>
            <DialogDescription>
              Se crea el movimiento con fecha de hoy y la próxima fecha avanza
              un periodo.
            </DialogDescription>
          </DialogHeader>
          {payOpen && (
            <PaymentForm
              recurrente={recurrente}
              debtPending={debtPending}
              onSuccess={() => setPayOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={reactivateOpen} onOpenChange={setReactivateOpen}>
        <DialogContent className={MOBILE_PANEL}>
          <DialogHeader>
            <DialogTitle>
              Reactivar:{' '}
              <span className="text-primary">{recurrente.nombre}</span>
            </DialogTitle>
            <DialogDescription>
              Revisa la próxima fecha: mientras estaba pausado puede haberse
              quedado atrás.
            </DialogDescription>
          </DialogHeader>
          {reactivateOpen && (
            <ReactivateForm
              recurrente={recurrente}
              onSuccess={() => setReactivateOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className={MOBILE_PANEL_WIDE}>
          <DialogHeader>
            <DialogTitle>
              Editar Recurrente:{' '}
              <span className="text-primary">{recurrente.nombre}</span>
            </DialogTitle>
          </DialogHeader>
          {editOpen && (
            <RecurrenteForm
              cuentas={cuentas}
              categorias={categorias}
              deudas={deudas}
              recurrente={recurrente}
              onSuccess={() => setEditOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar Recurrente?</DialogTitle>
            <DialogDescription>
              Los movimientos que ya registró se quedan. ¿Seguro que quieres
              eliminar:{' '}
              <span className="text-primary">{recurrente.nombre}</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={
                <Button variant={'outline'} type="button">
                  Cerrar
                </Button>
              }
            />
            <Button
              type="button"
              variant={'destructive'}
              onClick={confirmDelete}
              disabled={isPending}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
