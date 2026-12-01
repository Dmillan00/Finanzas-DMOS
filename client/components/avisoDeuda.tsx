'use client';

import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatAmount } from '@/lib/formatos';

// Si el pago supera lo que queda de la deuda, avisa y ofrece recortarlo.
// El formulario no deja enviar hasta que se ajuste (el back también lo bloquea).
export function exceedsLimit(amount: string, pending: number | null) {
  return pending !== null && Number(amount) > pending;
}

export default function DebtNotice({
  amount,
  pending,
  onAdjust,
}: {
  amount: string;
  pending: number | null;
  onAdjust: (value: string) => void;
}) {
  if (pending === null || !exceedsLimit(amount, pending)) {
    return null;
  }

  const remaining = pending.toFixed(2);

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-300"
    >
      <TriangleAlert className="size-4 shrink-0" />
      <span className="flex-1">
        Solo quedan {formatAmount(remaining)} por pagar de esta deuda.
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onAdjust(remaining)}
      >
        Ajustar a {formatAmount(remaining)}
      </Button>
    </div>
  );
}
