'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';

// Texto de una fila de lista: cortado con "…" por defecto;
// al tocarlo se despliega para leerlo completo.
export default function ExpandableText({
  primary,
  secondary,
}: {
  primary: string;
  secondary?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const clamp = expanded ? 'wrap-break-word' : 'truncate';

  return (
    <button
      type="button"
      onClick={() => setExpanded(!expanded)}
      aria-expanded={expanded}
      className="flex-1 min-w-0 text-left cursor-pointer"
    >
      <p className={cn('font-medium', clamp)}>{primary}</p>
      {secondary && (
        <p className={cn('text-sm text-muted-foreground', clamp)}>
          {secondary}
        </p>
      )}
    </button>
  );
}
