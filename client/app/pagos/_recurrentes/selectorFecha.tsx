'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Calendar1Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatearPeriodo } from '@/lib/formatos';

// proximaFecha llega como medianoche UTC: se pasa a un Date local del
// mismo día para que el calendario marque el día correcto
function fromUtcIso(iso: string) {
  const utcDate = new Date(iso);
  return new Date(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth(),
    utcDate.getUTCDate(),
  );
}

// Botón + calendario; manda la fecha como 'yyyy-MM-dd' en un input oculto
export default function SelectorFecha({
  id,
  name,
  inicialIso,
}: {
  id: string;
  name: string;
  inicialIso?: string;
}) {
  // Fecha elegida: la inicial si viene, hoy si no
  const [date, setDate] = useState<Date | undefined>(() =>
    inicialIso ? fromUtcIso(inicialIso) : new Date(),
  );
  // Lo que viaja en el form: texto 'yyyy-MM-dd'
  const value = date ? format(date, 'yyyy-MM-dd') : '';

  return (
    <>
      <Popover>
        <PopoverTrigger
          id={id}
          render={
            <Button
              className="w-full justify-start"
              type="button"
              variant={'outline'}
            >
              <Calendar1Icon />
              {date ? formatearPeriodo(value + 'T00:00:00Z') : 'Elige fecha'}
            </Button>
          }
        />
        <PopoverContent>
          <Calendar mode="single" selected={date} onSelect={setDate} />
        </PopoverContent>
      </Popover>
      <Input type="hidden" name={name} value={value} />
    </>
  );
}
