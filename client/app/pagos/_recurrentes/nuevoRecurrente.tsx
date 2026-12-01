'use client';

import { useState } from 'react';
import type { Categoria, Cuenta, Deuda } from '@/components/props';
import RecurrenteForm from './recurrenteForm';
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

export default function NuevoRecurrente({
  cuentas,
  categorias,
  deudas,
}: {
  cuentas: Cuenta[];
  categorias: Categoria[];
  deudas: Deuda[];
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
          <DialogTitle>Nuevo Recurrente</DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && (
          <RecurrenteForm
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
