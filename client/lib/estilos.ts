import { ArrowDownRight, ArrowLeftRight, ArrowUpRight } from 'lucide-react';

// DialogContent de los formularios cortos (cuentas y categorías):
// en móvil, panel pegado abajo que ocupa lo que mida el formulario;
// desde lg, centrado como el Dialog normal de shadcn.
export const MOBILE_PANEL =
  'top-auto bottom-0 left-0 max-w-none translate-x-0 translate-y-0 rounded-b-none rounded-t-2xl pb-8 sm:max-w-none ' +
  'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-w-sm lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:pb-6';

// DialogContent del formulario de movimiento (3 pasos): mismo panel de abajo
// que MOBILE_PANEL, con tope de alto por si se abre el calendario; desde lg,
// centrado y más ancho (el formulario de PC va en 3 columnas).
export const MOBILE_PANEL_WIDE =
  'top-auto bottom-0 left-0 max-h-[85dvh] max-w-none overflow-y-auto translate-x-0 translate-y-0 rounded-b-none rounded-t-2xl pb-8 sm:max-w-none ' +
  'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-h-none lg:max-w-2xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:pb-6';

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
