'use client';

import type { Account, Category, Debt, Movement } from '@/components/props';
import MovimientoForm from './movimientoForm';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MOBILE_FULLSCREEN } from '@/lib/estilos';

export default function EditarMovimiento({
  cuentas,
  categorias,
  deudas,
  movimiento,
  open,
  onOpenChange,
}: {
  cuentas: Account[];
  categorias: Category[];
  deudas?: Debt[];
  movimiento: Movement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={MOBILE_FULLSCREEN}>
        <DialogHeader className="max-lg:sr-only">
          <DialogTitle>
            Editar Movimiento:{' '}
            <span className="text-primary">{movimiento.nombre}</span>
          </DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && (
          <MovimientoForm
            cuentas={cuentas}
            categorias={categorias}
            deudas={deudas}
            movimiento={movimiento}
            onSuccess={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
