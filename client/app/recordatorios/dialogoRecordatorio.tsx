'use client';

import type { Reminder } from '@/components/props';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MOBILE_PANEL } from '@/lib/estilos';
import RecordatorioForm from './recordatorioForm';

// Dialog de crear/editar recordatorio. Lo controla la campana (no lleva
// trigger propio) porque se abre desde el panel, que se cierra antes.
// open: null = cerrado, 'new' = crear, un recordatorio = editarlo.
export default function DialogoRecordatorio({
  target,
  onClose,
}: {
  target: Reminder | 'new' | null;
  onClose: () => void;
}) {
  const reminder = target === 'new' ? undefined : (target ?? undefined);

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className={MOBILE_PANEL}>
        <DialogHeader>
          <DialogTitle>
            {reminder ? (
              <>
                Editar Recordatorio:{' '}
                <span className="text-primary">{reminder.nombre}</span>
              </>
            ) : (
              'Nuevo Recordatorio'
            )}
          </DialogTitle>
        </DialogHeader>
        {/* Solo se monta abierto, asi el form arranca limpio cada vez */}
        {target !== null && (
          <RecordatorioForm reminder={reminder} onSuccess={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}
