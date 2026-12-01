'use client';

import type { Account } from '@/components/props';
import { useState } from 'react';
import CuentaForm from './cuentaForm';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { MOBILE_PANEL } from '@/lib/estilos';

export default function EditarCuenta({ cuenta }: { cuenta: Account }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={'ghost'}
            className={'text-muted-foreground '}
            size="icon-sm"
          >
            <Pencil />
          </Button>
        }
      />
      <DialogContent className={MOBILE_PANEL}>
        <DialogHeader>
          <DialogTitle>
            Editar Cuenta: <span className="text-primary">{cuenta.nombre}</span>
          </DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && (
          <CuentaForm cuenta={cuenta} onSuccess={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
