'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import type { Reminder } from '@/components/props';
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
import { deleteReminder } from './actions';

// Confirmación de borrado. Lo controla la campana: reminder null = cerrado
export default function EliminarRecordatorio({
  reminder,
  onClose,
}: {
  reminder: Reminder | null;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  // Borra y cierra el dialogo solo si la API responde bien; si no, toast de error
  const confirmDelete = () => {
    if (reminder === null) {
      return;
    }

    startTransition(async () => {
      const result = await deleteReminder(reminder.recordatorioId);
      if (result.ok) {
        toast.success(result.message);
        onClose();
      } else {
        toast.error(result.message);
      }
    });
  };

  return (
    <Dialog
      open={reminder !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Eliminar Recordatorio?</DialogTitle>
          <DialogDescription>
            Esta acción no se puede deshacer, ¿estás seguro que quieres
            eliminar: <span className="text-primary">{reminder?.nombre}</span>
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
  );
}
