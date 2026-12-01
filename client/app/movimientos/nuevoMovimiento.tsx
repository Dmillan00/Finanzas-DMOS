'use client';

import type { Cuenta, Categoria, Deuda } from '@/components/props';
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
import { PANEL_MOVIL_ANCHO } from '@/lib/estilos';

export default function NuevoMovimiento({
  cuentas,
  categorias,
  deudas,
}: {
  cuentas: Cuenta[];
  categorias: Categoria[];
  deudas?: Deuda[];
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
      <DialogContent className={PANEL_MOVIL_ANCHO}>
        <DialogHeader>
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
