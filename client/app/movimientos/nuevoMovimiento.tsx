'use client';

import type { Account, Category, Debt } from '@/components/props';
import { useState } from 'react';
import MovimientoForm from './movimientoForm';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusIcon } from 'lucide-react';
import { MOBILE_FULLSCREEN } from '@/lib/estilos';

export default function NuevoMovimiento({
  cuentas,
  categorias,
  deudas,
}: {
  cuentas: Account[];
  categorias: Category[];
  deudas?: Debt[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant={'default'}>
            <PlusIcon />
            Nuevo
          </Button>
        }
      />
      <DialogContent className={MOBILE_FULLSCREEN}>
        <DialogHeader className="max-lg:sr-only">
          <DialogTitle>Nuevo Movimiento</DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && (
          <MovimientoForm
            cuentas={cuentas}
            categorias={categorias}
            deudas={deudas}
            onSuccess={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
