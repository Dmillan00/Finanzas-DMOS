import { ArrowDownRight, ArrowLeftRight, ArrowUpRight } from 'lucide-react';

// DialogContent de los formularios cortos (cuentas y categorías):
// en móvil, panel pegado abajo que ocupa lo que mida el formulario;
// desde lg, centrado como el Dialog normal de shadcn.
export const MOBILE_PANEL =
  'top-auto bottom-0 left-0 max-w-none translate-x-0 translate-y-0 rounded-b-none rounded-t-2xl pb-8 sm:max-w-none ' +
  'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-w-sm lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:pb-6';

// DialogContent de los formularios de recurrentes: mismo panel de abajo que
// MOBILE_PANEL, con tope de alto por si se abre el calendario; desde lg,
// centrado y más ancho (el formulario de PC va en 3 columnas).
export const MOBILE_PANEL_WIDE =
  'top-auto bottom-0 left-0 max-h-[85dvh] max-w-none overflow-y-auto translate-x-0 translate-y-0 rounded-b-none rounded-t-2xl pb-8 sm:max-w-none ' +
  'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-h-none lg:max-w-2xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:pb-6';

// DialogContent del formulario de movimiento: en móvil, pantalla completa
// (alto en dvh para que el teclado no tape el botón; sin la X de shadcn, el
// formulario trae su propia cabecera); desde lg, centrado como MOBILE_PANEL_WIDE.
// Es flex en móvil para que cabecera y botón queden fijos y el contenido haga scroll.
// Móvil: sube desde abajo con transition (interrumpible) de 250 ms y sale en 180 ms;
// con movimiento reducido solo cambia la opacidad. En PC se queda la animación base.
export const MOBILE_FULLSCREEN =
  'top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 sm:max-w-none ' +
  'max-lg:[&>[data-slot=dialog-close]]:hidden ' +
  'max-lg:data-open:animate-none max-lg:data-closed:animate-none ' +
  'max-lg:transition-[translate,opacity] max-lg:duration-250 max-lg:ease-(--ease-out) ' +
  'max-lg:data-starting-style:translate-y-full max-lg:data-starting-style:opacity-0 ' +
  'max-lg:data-ending-style:translate-y-full max-lg:data-ending-style:opacity-0 max-lg:data-ending-style:duration-180 ' +
  'motion-reduce:max-lg:data-starting-style:translate-y-0 motion-reduce:max-lg:data-ending-style:translate-y-0 ' +
  'lg:top-1/2 lg:left-1/2 lg:grid lg:h-auto lg:max-w-2xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:gap-6 lg:rounded-xl lg:p-6';

// DialogContent del panel de recordatorios en móvil: baja desde arriba,
// pegado al borde superior, con tope de alto y scroll si la lista es larga.
// Animación con transition (no keyframes, que no se pueden interrumpir) sobre
// transform y opacity: entra con ease-out en 250ms y sale más rápido (180ms).
// animate-none quita los keyframes (zoom + fade) que trae el Dialog base.
export const TOP_PANEL =
  'top-0 bottom-auto left-0 max-h-[85dvh] max-w-none overflow-y-auto translate-x-0 translate-y-0 rounded-t-none rounded-b-2xl sm:max-w-none ' +
  'data-open:animate-none data-closed:animate-none ' +
  'transition-[translate,opacity] duration-250 ease-(--ease-out) ' +
  'data-starting-style:-translate-y-full data-starting-style:opacity-0 ' +
  'data-ending-style:-translate-y-full data-ending-style:opacity-0 data-ending-style:duration-180 ' +
  'motion-reduce:transition-opacity motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-ending-style:translate-y-0';

// Respuesta al pulsar un botón: se encoge un poco. Sustituye al transition-all
// del Button base por las propiedades que de verdad cambian.
export const PRESS =
  'transition-[color,background-color,transform] duration-150 ease-(--ease-out) active:scale-[0.97]';

// Icono, colores y signo del monto de cada tipo (GASTO, INGRESO, TRANSFERENCIA).
// Lo comparten las listas de movimientos, categorias, recurrentes y dashboard:
// cada una usa solo los campos que necesita.
export const TYPE_STYLES = {
  GASTO: {
    icon: ArrowDownRight,
    classes: 'bg-red-500/15 text-red-400',
    sign: '-',
    amountColor: 'text-red-400',
  },
  INGRESO: {
    icon: ArrowUpRight,
    classes: 'bg-green-500/15 text-green-400',
    sign: '+',
    amountColor: 'text-sky-400',
  },
  TRANSFERENCIA: {
    icon: ArrowLeftRight,
    classes: 'bg-primary/15 text-primary',
    sign: '',
    amountColor: '',
  },
};
