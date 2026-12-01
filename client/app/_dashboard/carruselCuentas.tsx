'use client';

import type { Cuenta } from '@/components/props';
import { useState } from 'react';
import TarjetaCuenta from '@/components/tarjetaCuenta';
import EmptyState from '@/components/emptyState';
import { cn } from '@/lib/utils';

// Carrusel circular de cuentas: una tarjeta a la vez, con puntos de pagina y
// dos mitades tactiles (izquierda = anterior, derecha = siguiente)
export default function CarruselCuentas({ cuentas }: { cuentas: Cuenta[] }) {
  const [index, setIndex] = useState(0);
  const count = cuentas.length;
  const account = cuentas[index];

  function next() {
    setIndex((index + 1) % count);
  }

  function previous() {
    setIndex((index - 1 + count) % count);
  }

  if (count === 0) {
    return (
      <section className="flex flex-col gap-3 min-w-0">
        <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
          Cuentas
        </h2>
        <EmptyState>Sin cuentas</EmptyState>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 min-w-0">
      <h2 className="text-xs uppercase tracking-wider text-muted-foreground">
        Cuentas
      </h2>
      <TarjetaCuenta cuenta={account}>
        {/* Con una sola cuenta no hay nada que pasar: sin puntos ni zonas */}
        {count > 1 && (
          <>
            <ul
              aria-hidden
              className="flex gap-2 absolute right-3.5 top-3 pointer-events-none"
            >
              {cuentas.map((item, i) => (
                <li key={item.cuentaId}>
                  <span
                    className={cn(
                      'block size-2 rounded-full transition-colors duration-200',
                      i === index ? 'bg-white' : 'bg-white/40',
                    )}
                  />
                </li>
              ))}
            </ul>

            <button
              type="button"
              aria-label="Cuenta anterior"
              onClick={previous}
              className="group/zona absolute inset-y-0 left-0 w-1/2 cursor-pointer"
            >
              <span className="absolute inset-0 flex items-center pl-2.5 bg-linear-to-r from-black/45 to-transparent to-60% opacity-0 transition-opacity duration-150 ease-(--ease-out) group-hover/zona:opacity-100 group-focus-visible/zona:opacity-100" />
            </button>

            <button
              type="button"
              aria-label="Cuenta siguiente"
              onClick={next}
              className="group/zona absolute inset-y-0 right-0 w-1/2 cursor-pointer"
            >
              <span className="absolute inset-0 flex items-center justify-end pr-2.5 bg-linear-to-l from-black/45 to-transparent to-60% opacity-0 transition-opacity duration-150 ease-(--ease-out) group-hover/zona:opacity-100 group-focus-visible/zona:opacity-100" />
            </button>
          </>
        )}
      </TarjetaCuenta>
    </section>
  );
}
