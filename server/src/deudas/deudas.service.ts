import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateDeudaDto } from './dto/create-deuda.dto.js';
import { UpdateDeudaDto } from './dto/update-deuda.dto.js';
import { Deuda, Prisma } from '../generated/prisma/client.js';
import { importeMensual } from '../recurrentes/importe-mensual.js';

@Injectable()
export class DeudasService {
  private readonly prisma: PrismaService;

  constructor(prisma: PrismaService) {
    this.prisma = prisma;
  }

  // Porcentaje pagado, como mucho 100. Total 0 = resumen sin deudas (evita 0/0)
  private calculatePercentage(paid: Prisma.Decimal, total: Prisma.Decimal) {
    if (total.isZero()) {
      return new Prisma.Decimal(0);
    }
    return Prisma.Decimal.min(100, paid.div(total).times(100));
  }

  // Arma la deuda que ve el front: pagado, pendiente, porcentaje y saldada.
  // No consulta la BD (recibe lo pagado ya sumado) y calcula con Decimal:
  // el front no hace cuentas
  private buildDebt(debt: Deuda, paid: Prisma.Decimal) {
    const total = new Prisma.Decimal(debt.montoTotal);
    // Nunca negativo (un pago de más anterior a la regla cuenta como saldada)
    const pending = Prisma.Decimal.max(0, total.minus(paid));
    const percentage = this.calculatePercentage(paid, total).toDecimalPlaces(
      0,
    );

    return {
      ...debt,
      pagado: paid,
      pendiente: pending,
      porcentaje: percentage,
      saldada: pending.isZero(),
    };
  }

  // Suma los pagos de una deuda y la arma con buildDebt.
  // excludedMovementId: al editar un pago, su importe antiguo no cuenta
  private async getDebtWithBalance(debt: Deuda, excludedMovementId?: number) {
    const payments = await this.prisma.movimiento.aggregate({
      where: {
        deudaId: debt.deudaId,
        ...(excludedMovementId !== undefined && {
          movimientoId: { not: excludedMovementId },
        }),
      },
      _sum: { monto: true },
    });

    const paid = payments._sum.monto ?? new Prisma.Decimal(0);
    return this.buildDebt(debt, paid);
  }

  // Pendiente de una deuda para validar pagos (400 si no existe, no 404)
  private async getPendingAmount(debtId: number, excludedMovementId?: number) {
    const debt = await this.prisma.deuda.findUnique({
      where: { deudaId: debtId },
    });
    if (!debt) {
      throw new BadRequestException(`La deuda con ID ${debtId} no existe`);
    }
    const { pendiente: pending } = await this.getDebtWithBalance(
      debt,
      excludedMovementId,
    );
    return pending;
  }

  // 400 si la deuda está saldada o el pago se pasa de lo que falta.
  // El front avisa antes, pero la regla se garantiza aquí.
  // Lo usan movimientos y recurrentes
  async checkDebtPayment(
    debtId: number,
    amount: Prisma.Decimal | number | string,
    excludedMovementId?: number,
  ) {
    const pending = await this.getPendingAmount(debtId, excludedMovementId);

    if (pending.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Esta deuda ya está saldada');
    }

    if (new Prisma.Decimal(amount).greaterThan(pending)) {
      throw new BadRequestException(
        `Solo quedan ${pending.toFixed(2)} € por pagar de esta deuda`,
      );
    }
  }

  // Si la deuda queda saldada (por un pago o al editar el total),
  // pausa sus cuotas recurrentes
  async closeIfPaidOff(debtId: number) {
    const pending = await this.getPendingAmount(debtId);

    if (pending.lessThanOrEqualTo(0)) {
      await this.prisma.recurrente.updateMany({
        where: { deudaId: debtId, activo: true },
        data: { activo: false },
      });
    }
  }

  // Totales de la pestaña Deudas: lo pendiente, lo pagado y las cuotas al mes
  async findSummary() {
    const debts = await this.findAll();

    let total = new Prisma.Decimal(0);
    let paid = new Prisma.Decimal(0);
    let pending = new Prisma.Decimal(0);
    for (const debt of debts) {
      total = total.plus(debt.montoTotal);
      paid = paid.plus(debt.pagado);
      pending = pending.plus(debt.pendiente);
    }

    // Cuotas = recurrentes activos enlazados a una deuda
    const debtPayments = await this.prisma.recurrente.findMany({
      where: { activo: true, deudaId: { not: null } },
    });
    const monthlyDebtPayments = debtPayments.reduce(
      (sum, recurring) => sum.plus(importeMensual(recurring)),
      new Prisma.Decimal(0),
    );

    const percentage = this.calculatePercentage(paid, total);

    return {
      numDeudas: debts.length,
      total: total.toFixed(2),
      pagado: paid.toFixed(2),
      pendiente: pending.toFixed(2),
      porcentaje: percentage.toFixed(0),
      cuotasMes: monthlyDebtPayments.toFixed(2),
    };
  }

  // Crear deuda (nueva, así que no tiene pagos)
  async create(data: CreateDeudaDto) {
    const debt = await this.prisma.deuda.create({ data });
    return this.buildDebt(debt, new Prisma.Decimal(0));
  }

  // Obtener todas las deudas con sus pagos, la más nueva primero
  async findAll() {
    const debts = await this.prisma.deuda.findMany({
      orderBy: { deudaId: 'desc' },
    });

    const paymentSums = await this.prisma.movimiento.groupBy({
      by: ['deudaId'],
      _sum: { monto: true },
      where: { deudaId: { not: null } },
    });

    // Suma de pagos por deuda: 2 consultas en total, sin N+1
    const paidByDebtId = new Map<number, Prisma.Decimal>();
    for (const payment of paymentSums) {
      if (payment.deudaId !== null && payment._sum.monto !== null) {
        paidByDebtId.set(payment.deudaId, payment._sum.monto);
      }
    }

    return debts.map((debt) =>
      this.buildDebt(
        debt,
        paidByDebtId.get(debt.deudaId) ?? new Prisma.Decimal(0),
      ),
    );
  }

  // Obtener una deuda (404 si no existe)
  async findOne(id: number) {
    const debt = await this.prisma.deuda.findUnique({
      where: { deudaId: id },
    });
    if (!debt) {
      throw new NotFoundException(`La deuda con ID ${id} no fue encontrada`);
    }
    return await this.getDebtWithBalance(debt);
  }

  // Actualizar deuda; si queda saldada, pausa sus recurrentes
  async update(id: number, data: UpdateDeudaDto) {
    try {
      const debt = await this.prisma.deuda.update({
        where: { deudaId: id },
        data,
      });
      await this.closeIfPaidOff(id);
      return await this.getDebtWithBalance(debt);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`La deuda con ID ${id} no fue encontrada`);
      }
      throw error;
    }
  }

  // Borrar deuda (409 si tiene pagos o recurrentes)
  async delete(id: number) {
    try {
      return await this.prisma.deuda.delete({
        where: { deudaId: id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`La deuda con ID ${id} no fue encontrada`);
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          `No se puede eliminar la deuda porque tiene pagos o recurrentes asociados`,
        );
      }
      throw error;
    }
  }
}
