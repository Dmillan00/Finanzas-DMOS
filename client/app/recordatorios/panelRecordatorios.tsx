'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, Pencil, PlusIcon, Trash } from 'lucide-react';
import type { PendingResponse, Reminder } from '@/components/props';
import EmptyState from '@/components/emptyState';
import ExpandableText from '@/components/textoDesplegable';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { PRESS } from '@/lib/estilos';
import {
  daysText,
  daysUntil,
  formatAmount,
  formatPeriod,
} from '@/lib/formatos';
import { markReminderDone } from './actions';
import { FREQUENCY_OPTIONS } from './recordatorioForm';

// Texto de cuándo toca; en rojo si ya pasó
function DueText({ iso }: { iso: string }) {
  const days = daysUntil(iso);

  return (
    <span
      className={cn(
        'text-xs text-muted-foreground',
        days < 0 && 'text-destructive',
      )}
    >
      {daysText(days)}
    </span>
  );
}

// Fila de pendiente: recordatorio con botón Hecho
function PendingReminderRow({ reminder }: { reminder: Reminder }) {
  const [isPending, startTransition] = useTransition();
  // La fila se funde al pulsar Hecho, sin esperar a la API; si falla, vuelve
  const [leaving, setLeaving] = useState(false);

  const markDone = () => {
    setLeaving(true);
    startTransition(async () => {
      const result = await markReminderDone(reminder.recordatorioId);
      if (result.ok) {
        toast.success(result.message);
      } else {
        setLeaving(false);
        toast.error(result.message);
      }
    });
  };

  return (
    <li
      className={cn(
        'flex items-center gap-3 px-3 py-2 transition-opacity duration-150 ease-out',
        leaving && 'pointer-events-none opacity-0',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <ExpandableText
          primary={reminder.nombre}
          secondary={reminder.mensaje ?? undefined}
        />
        <DueText iso={reminder.proximaFecha} />
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className={PRESS}
        onClick={markDone}
        disabled={isPending}
      >
        <Check />
        Hecho
      </Button>
    </li>
  );
}

// Panel de la campana: pestañas Pendientes | Todos y botón Nuevo.
// Las acciones que abren dialogos (nuevo, editar, borrar) las resuelve la
// campana, porque cierra este panel antes de abrirlos.
export default function PanelRecordatorios({
  reminders,
  pending,
  onNew,
  onEdit,
  onDelete,
  onNavigate,
}: {
  reminders: Reminder[];
  pending: PendingResponse;
  onNew: () => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (reminder: Reminder) => void;
  onNavigate: () => void;
}) {
  const hasPending = pending.recordatorios.length + pending.pagos.length > 0;

  return (
    <Tabs defaultValue="pendientes" className="w-full">
      <div className="flex items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="pendientes">Pendientes</TabsTrigger>
          <TabsTrigger value="todos">Todos</TabsTrigger>
        </TabsList>
        <Button type="button" size="sm" className={PRESS} onClick={onNew}>
          <PlusIcon />
          Nuevo
        </Button>
      </div>

      <TabsContent value="pendientes">
        {hasPending ? (
          <ul className="divide-y rounded-xl border overflow-hidden">
            {pending.recordatorios.map((reminder) => (
              <PendingReminderRow
                key={'r' + reminder.recordatorioId}
                reminder={reminder}
              />
            ))}
            {pending.pagos.map((payment) => (
              <li
                key={'p' + payment.recurrenteId}
                className="flex items-center gap-3 px-3 py-2"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <ExpandableText
                    primary={payment.nombre}
                    secondary={formatAmount(payment.monto)}
                  />
                  <DueText iso={payment.proximaFecha} />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className={PRESS}
                  nativeButton={false}
                  render={<Link href="/pagos" onClick={onNavigate} />}
                >
                  Ver pago
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState className="py-8">Nada pendiente</EmptyState>
        )}
      </TabsContent>

      <TabsContent value="todos">
        {reminders.length > 0 ? (
          <ul className="divide-y rounded-xl border overflow-hidden">
            {reminders.map((reminder) => {
              const frequency = FREQUENCY_OPTIONS.find(
                (option) => option.value === reminder.frecuencia,
              );

              return (
                <li
                  key={reminder.recordatorioId}
                  className="flex items-center gap-1 px-3 py-2"
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <ExpandableText
                      primary={reminder.nombre}
                      secondary={reminder.mensaje ?? undefined}
                    />
                    <span className="text-xs text-muted-foreground">
                      {formatPeriod(reminder.proximaFecha)} · {frequency?.label}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className={cn(PRESS, 'text-muted-foreground')}
                    aria-label="Editar"
                    onClick={() => onEdit(reminder)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className={cn(
                      PRESS,
                      'text-muted-foreground hover:text-destructive',
                    )}
                    aria-label="Eliminar"
                    onClick={() => onDelete(reminder)}
                  >
                    <Trash />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState className="py-8">Sin recordatorios</EmptyState>
        )}
      </TabsContent>
    </Tabs>
  );
}
