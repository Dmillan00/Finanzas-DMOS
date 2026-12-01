'use client';

import { useState } from 'react';
import type { Category, Account, Debt } from '@/components/props';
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
import { MOBILE_PANEL_WIDE } from '@/lib/estilos';

export default function NuevoRecurrente({
  cuentas,
  categorias,
  deudas,
}: {
  cuentas: Account[];
  categorias: Category[];
  deudas: Debt[];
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
      <DialogContent className={MOBILE_PANEL_WIDE}>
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
