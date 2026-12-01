'use client';
import { useState } from 'react';
import CategoriaForm from './categoriaForm';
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

export default function NuevaCategoria() {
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
      <DialogContent className={MOBILE_PANEL}>
        <DialogHeader>
          <DialogTitle>Nueva Categoría</DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && <CategoriaForm onSuccess={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
