'use client';

import { useState, useTransition } from 'react';
import type { Category, Account, Debt } from '@/components/props';
import { MoreVertical, Pencil, Trash } from 'lucide-react';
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
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { MOBILE_PANEL, MOBILE_FULLSCREEN } from '@/lib/estilos';
import { deleteDebt } from './actions';
import DeudaForm from './deudaForm';
import MovimientoForm from '../../movimientos/movimientoForm';

// Añadir pago = nuevo movimiento GASTO con la deuda ya elegida.
// Se usa en la cabecera (PC) y al pie de la tarjeta (móvil).
export function AnadirPago({
  deuda,
  deudas,
  cuentas,
  categorias,
  className,
}: {
  deuda: Debt;
  deudas: Debt[];
  cuentas: Account[];
  categorias: Category[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={'outline'}
        size="sm"
        className={cn('border-primary/50 text-primary', className)}
        onClick={() => setOpen(true)}
      >
        Añadir pago
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={MOBILE_FULLSCREEN}>
          <DialogHeader className="max-lg:sr-only">
            <DialogTitle>
              Pago de: <span className="text-primary">{deuda.nombre}</span>
            </DialogTitle>
          </DialogHeader>
          {open && (
            <MovimientoForm
              cuentas={cuentas}
              categorias={categorias}
              deudas={deudas}
              tipoInicial="GASTO"
              deudaInicial={deuda.deudaId}
              onSuccess={() => setOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// Acciones de cada deuda: añadir pago, editar y borrar.
// Guarda el estado de abierto de los 2 dialogos
export default function AccionesDeuda({
  deuda,
  saldada,
  deudas,
  cuentas,
  categorias,
}: {
  deuda: Debt;
  saldada: boolean;
  deudas: Debt[];
  cuentas: Account[];
  categorias: Category[];
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Borra y cierra el dialogo solo si la API responde bien; si no, toast de error
  const confirmDelete = () => {
    startTransition(async () => {
      const result = await deleteDebt(deuda.deudaId);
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
      {/* Saldada: ya no admite pagos. En móvil va abajo de la tarjeta */}
      {!saldada && (
        <AnadirPago
          deuda={deuda}
          deudas={deudas}
          cuentas={cuentas}
          categorias={categorias}
          className="hidden lg:inline-flex"
        />
      )}

      {/* PC: iconos */}
      <div className="hidden lg:flex">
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
      <div className="lg:hidden">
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className={MOBILE_PANEL}>
          <DialogHeader>
            <DialogTitle>
              Editar Deuda: <span className="text-primary">{deuda.nombre}</span>
            </DialogTitle>
          </DialogHeader>
          {editOpen && (
            <DeudaForm deuda={deuda} onSuccess={() => setEditOpen(false)} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar Deuda?</DialogTitle>
            <DialogDescription>
              Solo se puede eliminar si no tiene pagos ni recurrentes enlazados.
              ¿Seguro que quieres eliminar:{' '}
              <span className="text-primary">{deuda.nombre}</span>?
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
