import { cn } from '@/lib/utils';

// Aviso de lista vacia ("Sin cuentas", "Sin movimientos"...): recuadro de
// borde discontinuo. className permite ajustar el margen o el tamaño en cada sitio.
export default function EmptyState({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        'rounded-xl border border-dashed py-12 text-center text-muted-foreground',
        className,
      )}
    >
      {children}
    </p>
  );
}
