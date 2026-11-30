import {
  Periodicidad,
  Prisma,
  type Recurrente,
} from '../generated/prisma/client.js';

// Importe al mes de un recurrente: los anuales se prorratean entre 12.
// Lo usan los resúmenes de recurrentes y de deudas (cuotas al mes).
export function monthlyAmount(
  recurrent: Pick<Recurrente, 'monto' | 'periodicidad'>,
) {
  const amount = new Prisma.Decimal(recurrent.monto);
  return recurrent.periodicidad === Periodicidad.ANUAL
    ? amount.div(12)
    : amount;
}
