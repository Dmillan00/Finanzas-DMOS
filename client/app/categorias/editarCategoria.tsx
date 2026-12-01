'use client';

import type { Category } from '@/components/props';
import { useState } from 'react';
import CategoriaForm from './categoriaForm';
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

export default function EditarCategoria({
  categoria,
}: {
  categoria: Category;
}) {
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
            Editar Categoría:{' '}
            <span className="text-primary">{categoria.nombre}</span>
          </DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {open && (
          <CategoriaForm
            categoria={categoria}
            onSuccess={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
