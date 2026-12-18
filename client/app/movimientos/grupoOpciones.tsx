'use client';

import { useEffect, useRef } from 'react';
import { CheckIcon, CreditCardIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { PRESS } from '@/lib/estilos';

// Listas de botones de opción única del formulario de movimiento (solo móvil;
// en PC el formulario usa Select). Ninguna guarda la opción marcada: la recibe
// en `value` y avisa con `onChange`; el estado vive en movimientoForm.tsx.
// Tocar la opción ya marcada no la desmarca.

// Una opción. `activeClassName` son clases que solo se aplican a esta opción
// cuando está marcada (OptionGroup las usa para el color de cada tipo).
export type Option = { label: string; value: string; activeClassName?: string };

// Los 3 botones de tipo del paso 1. `itemClassName` es el aspecto común de los
// botones (lo pasa el formulario).
export function OptionGroup({
  labelId,
  options,
  value,
  onChange,
  disabled,
  itemClassName,
}: {
  labelId: string; // id de la etiqueta del grupo (para lectores de pantalla)
  options: Option[];
  value: string; // valor de la opción marcada; '' = ninguna
  onChange: (value: string) => void;
  disabled?: boolean;
  itemClassName: string;
}) {
  return (
    <ToggleGroup
      aria-labelledby={labelId}
      // ToggleGroup espera una lista de valores marcados; aquí solo hay uno
      value={value ? [value] : []}
      onValueChange={(next) => {
        // Lista vacía = se tocó la opción ya marcada: se ignora
        if (next.length > 0) {
          onChange(next[0]);
        }
      }}
      disabled={disabled}
      spacing={2}
      className="grid w-full grid-cols-3"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          // Si dos clases se contradicen, gana la última de cn
          className={cn(
            PRESS,
            'h-[50px] min-h-0 w-full min-w-0 justify-center border-0 px-1 text-center whitespace-normal',
            itemClassName,
            option.activeClassName,
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

// Qué opciones se pintan en una OptionList. `max` = cuántas caben contraída.
// - Abierta, o con solo 1 opción de más: se pintan todas.
// - Contraída: las primeras `max`; si la marcada no está entre ellas, ocupa el
//   último hueco (así siempre se ve).
// `hidden` = cuántas quedan sin pintar (el número de "Ver N más").
function visibleOptions(
  options: Option[],
  selected: string,
  max: number,
  open: boolean,
) {
  const hidden = options.length - max;

  if (open || hidden <= 1) {
    return { visible: options, hidden: 0 };
  }

  const visible = options.slice(0, max);
  const selectedOption = options.find((option) => option.value === selected);

  if (selectedOption && !visible.includes(selectedOption)) {
    visible[max - 1] = selectedOption;
  }

  return { visible, hidden };
}

// Lista del paso 2 con botón "Ver N más" / "Ver menos". Dos aspectos:
// - 'grid': categorías, 3 columnas, 8 contraída; el botón es la novena caja.
// - 'rows': cuentas, una por fila, 2 contraída; el botón va debajo.
// Contraer solo oculta opciones: la marcada sigue guardada en el formulario.
export function OptionList({
  labelId,
  options,
  value,
  onChange,
  variant,
  open,
  onToggleOpen,
  scrollOnOpen,
}: {
  labelId: string; // id de la etiqueta del grupo
  options: Option[];
  value: string; // valor de la opción marcada; '' = ninguna
  onChange: (value: string) => void;
  variant: 'grid' | 'rows';
  // La abre/cierra el formulario (no esta lista), para que solo haya una
  // abierta a la vez
  open: boolean;
  onToggleOpen: () => void; // al pulsar "Ver más" / "Ver menos"
  scrollOnOpen?: boolean; // al abrir, desplaza el paso hasta el inicio de la lista
}) {
  const isGrid = variant === 'grid';
  const max = isGrid ? 8 : 2;
  const { visible, hidden } = visibleOptions(options, value, max, open);

  // Para desplazar hasta esta lista al abrirla
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollOnOpen) {
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      ref.current?.scrollIntoView({
        block: 'start',
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    }
  }, [open, scrollOnOpen]);

  // Mismo criterio que visibleOptions: con 1 sola de más no hay botón
  const canCollapse = options.length - max > 1;
  const moreButton = canCollapse && (
    <Button
      type="button"
      variant="outline"
      aria-expanded={open}
      onClick={onToggleOpen}
      className={cn(
        PRESS,
        'border-primary bg-transparent text-[13px] text-primary hover:bg-primary/10 hover:text-primary dark:border-primary dark:bg-transparent',
        isGrid ? 'h-12 rounded-xl' : 'h-11 self-start rounded-full px-4',
      )}
    >
      {open ? 'Ver menos' : `Ver ${hidden} más`}
    </Button>
  );

  return (
    // scroll-mt-12: al desplazar, deja espacio arriba para ver la etiqueta
    <div ref={ref} className="scroll-mt-12">
      <ToggleGroup
        aria-labelledby={labelId}
        value={value ? [value] : []}
        onValueChange={(next) => {
          // Lista vacía = se tocó la opción ya marcada: se ignora
          if (next.length > 0) {
            onChange(next[0]);
          }
        }}
        spacing={isGrid ? 1.5 : 2}
        className={cn(
          'w-full',
          isGrid ? 'grid grid-cols-3' : 'flex flex-col items-stretch',
        )}
      >
        {visible.map((option) =>
          isGrid ? (
            // Caja gris; la marcada, en primary. Un nombre largo pasa a 2 líneas
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              className={cn(
                PRESS,
                'h-12 min-w-0 justify-center rounded-xl bg-muted px-1.5 text-center text-[13px] leading-tight whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:aria-pressed:bg-primary',
              )}
            >
              {option.label}
            </ToggleGroupItem>
          ) : (
            // Solo borde; la marcada, en primary y con check a la derecha
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              className={cn(
                PRESS,
                'h-14 w-full min-w-0 justify-start gap-3 rounded-[14px] border border-input px-3.5 text-left text-sm whitespace-normal aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:aria-pressed:bg-primary',
              )}
            >
              <CreditCardIcon className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">{option.label}</span>
              {value === option.value && (
                <CheckIcon className="size-5 shrink-0" />
              )}
            </ToggleGroupItem>
          ),
        )}
        {/* Dentro del grupo para ser la última celda de la rejilla/lista */}
        {moreButton}
      </ToggleGroup>
    </div>
  );
}
