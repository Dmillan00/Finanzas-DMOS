'use client';

import type { Category, Account, MovementType } from '@/components/props';
import { useState } from 'react';
import MovimientoForm from '../movimientos/movimientoForm';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { TYPE_STYLES, MOBILE_FULLSCREEN } from '@/lib/estilos';

// Un boton redondo por tipo; el icono sale de TYPE_STYLES
const BUTTONS: { type: MovementType; label: string; classes: string }[] = [
  { type: 'INGRESO', label: 'Ingreso', classes: 'bg-green-400' },
  { type: 'GASTO', label: 'Gasto', classes: 'bg-red-400' },
  { type: 'TRANSFERENCIA', label: 'Transferir', classes: 'bg-primary' },
];

// Atajo para crear un movimiento: al tocar un tipo se abre el formulario
// ya con ese tipo elegido.
export default function NuevoMovimiento({
  cuentas,
  categorias,
}: {
  cuentas: Account[];
  categorias: Category[];
}) {
  // Tipo del boton tocado; null = dialogo cerrado
  const [type, setType] = useState<MovementType | null>(null);

  return (
    <section className="flex flex-col gap-3 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 min-w-0">
      <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
        Nuevo movimiento
      </h2>

      <div className="flex-1 flex items-center justify-around">
        {BUTTONS.map((button) => {
          const Icon = TYPE_STYLES[button.type].icon;
          return (
            <button
              key={button.type}
              type="button"
              onClick={() => setType(button.type)}
              className="flex flex-col items-center gap-2 text-sm transition-transform duration-150 ease-(--ease-out) active:scale-[0.97]"
            >
              <span
                className={cn(
                  'size-15 rounded-full text-primary-foreground flex items-center justify-center',
                  button.classes,
                )}
              >
                <Icon />
              </span>
              {button.label}
            </button>
          );
        })}
      </div>

      <Dialog
        open={type !== null}
        onOpenChange={(open) => {
          if (!open) {
            setType(null);
          }
        }}
      >
        <DialogContent className={MOBILE_FULLSCREEN}>
          <DialogHeader className="max-lg:sr-only">
            <DialogTitle>Nuevo Movimiento</DialogTitle>
          </DialogHeader>
          {type && (
            <MovimientoForm
              cuentas={cuentas}
              categorias={categorias}
              tipoInicial={type}
              onSuccess={() => setType(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
