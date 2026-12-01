'use client';

import { useState } from 'react';
import { Bell } from 'lucide-react';
import type { PendingResponse, Reminder } from '@/components/props';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useIsMobile } from '@/lib/clientHooks';
import { daysUntil } from '@/lib/formatos';
import { PRESS, TOP_PANEL } from '@/lib/estilos';
import { cn } from '@/lib/utils';
import DialogoRecordatorio from '@/app/recordatorios/dialogoRecordatorio';
import EliminarRecordatorio from '@/app/recordatorios/eliminarRecordatorio';
import PanelRecordatorios from '@/app/recordatorios/panelRecordatorios';

const EMPTY_PENDING: PendingResponse = { recordatorios: [], pagos: [] };

// Campana de la cabecera con el contador de pendientes. PC: desplegable bajo
// la campana; móvil: panel que baja desde arriba. Los datos llegan del layout
// (null si la API falló: la campana se muestra vacía y la app sigue).
export default function CampanaRecordatorios({
  reminders,
  pending,
}: {
  reminders: Reminder[] | null;
  pending: PendingResponse | null;
}) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  // null = cerrado, 'new' = crear, un recordatorio = editarlo
  const [formTarget, setFormTarget] = useState<Reminder | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);

  const safePending = pending ?? EMPTY_PENDING;
  const count = safePending.recordatorios.length + safePending.pagos.length;
  // Hay alguno que toca hoy (o ya pasó): el contador se pone dorado para llamar la atención
  const urgent = [...safePending.recordatorios, ...safePending.pagos].some(
    (item) => daysUntil(item.proximaFecha) <= 0,
  );

  // Los dialogos viven fuera del panel: se cierra el panel y se abre el dialogo
  const panel = (
    <PanelRecordatorios
      reminders={reminders ?? []}
      pending={safePending}
      onNew={() => {
        setOpen(false);
        setFormTarget('new');
      }}
      onEdit={(reminder) => {
        setOpen(false);
        setFormTarget(reminder);
      }}
      onDelete={(reminder) => {
        setOpen(false);
        setDeleteTarget(reminder);
      }}
      onNavigate={() => setOpen(false)}
    />
  );

  const bellButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(PRESS, 'relative size-11 rounded-xl')}
      aria-label={
        count > 0 ? `Recordatorios, ${count} pendientes` : 'Recordatorios'
      }
      onClick={isMobile ? () => setOpen(true) : undefined}
    >
      <Bell className={cn('size-5', urgent && 'campana-agitar')} />
      {count > 0 && (
        <Badge
          className={cn(
            'absolute top-0 right-0 h-4 min-w-4 px-1 text-[10px]',
            urgent && 'bg-amber-400 text-amber-950',
          )}
        >
          {count}
        </Badge>
      )}
    </Button>
  );

  return (
    <>
      {isMobile ? (
        <>
          {bellButton}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className={TOP_PANEL}>
              <DialogHeader>
                <DialogTitle>Recordatorios</DialogTitle>
              </DialogHeader>
              {panel}
            </DialogContent>
          </Dialog>
        </>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={bellButton} />
          <PopoverContent align="end" className="w-96">
            <PopoverHeader>
              <PopoverTitle>Recordatorios</PopoverTitle>
            </PopoverHeader>
            {panel}
          </PopoverContent>
        </Popover>
      )}

      <DialogoRecordatorio
        target={formTarget}
        onClose={() => setFormTarget(null)}
      />
      <EliminarRecordatorio
        reminder={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
