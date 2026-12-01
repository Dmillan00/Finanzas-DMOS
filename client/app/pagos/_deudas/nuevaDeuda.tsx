'use client';

import { useState } from 'react';
import DeudaForm from './deudaForm';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { PlusIcon } from 'lucide-react';
import { MOBILE_PANEL } from '@/lib/estilos';

export default function NuevaDeuda() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant={'default'}>
            <PlusIcon />
            Nueva
          </Button>
        }
      />
      <DialogContent className={MOBILE_PANEL}>
        <DialogHeader>
          <DialogTitle>Nueva Deuda</DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && <DeudaForm onSuccess={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
