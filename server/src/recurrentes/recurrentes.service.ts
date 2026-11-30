import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeudasService } from '../deudas/deudas.service.js';
import { CreateRecurrenteDto } from './dto/create-recurrente.dto.js';
import { UpdateRecurrenteDto } from './dto/update-recurrente.dto.js';
import { RegistrarPagoDto } from './dto/registrar-pago.dto.js';
import { monthlyAmount } from './monthly-amount.js';
import {
  Categoria,
  Periodicidad,
  Prisma,
  TipoMovimientoCategoria,
} from '../generated/prisma/client.js';

@Injectable()
export class RecurrentesService {
  private readonly prisma: PrismaService;
  private readonly deudasService: DeudasService;

  constructor(prisma: PrismaService, deudasService: DeudasService) {
    this.prisma = prisma;
    this.deudasService = deudasService;
  }

  // Categoría de un recurrente (400 si no existe)
  private async findCategory(categoryId: number) {
    const category = await this.prisma.categoria.findUnique({
      where: { categoriaId: categoryId },
    });
    if (!category) {
      throw new BadRequestException(
        `La categoria con ID ${categoryId} no existe`,
      );
    }
    return category;
  }

  // La categoría debe ser del mismo tipo y las deudas solo admiten GASTO
  private validateRules(
    type: TipoMovimientoCategoria,
    category: Categoria,
    debtId: number | null,
  ) {
    if (category.tipo !== type) {
      throw new BadRequestException(`El tipo de la categoría no coincide`);
    }

    if (debtId != null && type !== TipoMovimientoCategoria.GASTO) {
      throw new BadRequestException(`Una deuda solo se paga con un GASTO`);
    }
  }

  // Suma 1 mes o 1 año; el día se recorta al último del mes (29-31)
  private advanceDate(date: Date, periodicity: Periodicidad): Date {
    let year = date.getUTCFullYear();
    let month = date.getUTCMonth();
    let day = date.getUTCDate();

    if (periodicity === Periodicidad.MENSUAL) {
      month += 1;
    }

    if (periodicity === Periodicidad.ANUAL) {
      year += 1;
    }

    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    day = Math.min(day, lastDay);

    return new Date(Date.UTC(year, month, day));
  }

  // Crear recurrente
  async create(data: CreateRecurrenteDto) {
    const category = await this.findCategory(data.categoriaId);

    this.validateRules(data.tipo, category, data.deudaId ?? null);

    const parsedDate = new Date(data.proximaFecha);

    const prismaData = { ...data, proximaFecha: parsedDate };

    try {
      return await this.prisma.recurrente.create({
        data: prismaData,
        include: { categoria: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException(
          `No se puede crear el recurrente porque la cuenta o la deuda no existe`,
        );
      }
      throw error;
    }
  }

  // Total de suscripciones al mes (activas y de GASTO; anuales ÷ 12)
  async findSummary() {
    const subscriptions = await this.prisma.recurrente.findMany({
      where: {
        activo: true,
        esSuscripcion: true,
        tipo: TipoMovimientoCategoria.GASTO,
      },
    });

    const monthlyTotal = subscriptions.reduce(
      (total, subscription) => total.plus(monthlyAmount(subscription)),
      new Prisma.Decimal(0),
    );

    return { suscripcionesMes: monthlyTotal.toFixed(2) };
  }

  // Obtener todos los recurrentes, el de fecha más próxima primero
  async findAll() {
    return this.prisma.recurrente.findMany({
      orderBy: [{ proximaFecha: 'asc' }, { recurrenteId: 'desc' }],
      include: { categoria: true },
    });
  }

  // Obtener un recurrente (404 si no existe)
  async findOne(id: number) {
    const recurrent = await this.prisma.recurrente.findUnique({
      where: { recurrenteId: id },
      include: { categoria: true },
    });

    if (!recurrent) {
      throw new NotFoundException(
        `El recurrente con ID ${id} no fue encontrado`,
      );
    }
    return recurrent;
  }

  // Actualizar recurrente (el tipo no cambia)
  async update(id: number, data: UpdateRecurrenteDto) {
    const existingRecurrent = await this.findOne(id);

    const categoryId = data.categoriaId ?? existingRecurrent.categoriaId;

    const debtId =
      data.deudaId !== undefined ? data.deudaId : existingRecurrent.deudaId;

    const category = await this.findCategory(categoryId);

    this.validateRules(existingRecurrent.tipo, category, debtId);

    // No se puede reactivar si su deuda ya está saldada
    if (data.activo && debtId != null) {
      const debt = await this.deudasService.findOne(debtId);
      if (debt.saldada) {
        throw new BadRequestException('La deuda ya está saldada');
      }
    }

    const parsedDate = data.proximaFecha
      ? new Date(data.proximaFecha)
      : undefined;

    const prismaData = { ...data, proximaFecha: parsedDate };

    try {
      return await this.prisma.recurrente.update({
        where: { recurrenteId: id },
        data: prismaData,
        include: { categoria: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El recurrente con ID ${id} no fue encontrado`,
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException(
          `No se puede actualizar el recurrente porque la cuenta o la deuda no existe`,
        );
      }
      throw error;
    }
  }

  // Borrar recurrente
  async delete(id: number) {
    try {
      return await this.prisma.recurrente.delete({
        where: { recurrenteId: id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El recurrente con ID ${id} no fue encontrado`,
        );
      }
      throw error;
    }
  }

  // Crea el movimiento y avanza la próxima fecha.
  // El monto del body es opcional: si no viene, se usa el del recurrente
  async registerPayment(id: number, dto?: RegistrarPagoDto) {
    const recurrent = await this.findOne(id);

    if (!recurrent.activo) {
      throw new BadRequestException('El recurrente está pausado');
    }

    const amount = dto?.monto ?? recurrent.monto;

    if (recurrent.deudaId != null) {
      await this.deudasService.checkDebtPayment(recurrent.deudaId, amount);
    }

    const [movement, updatedRecurrent] = await this.prisma.$transaction([
      this.prisma.movimiento.create({
        data: {
          nombre: recurrent.nombre,
          monto: amount,
          tipo: recurrent.tipo,
          cuentaBaseId: recurrent.cuentaId,
          categoriaId: recurrent.categoriaId,
          deudaId: recurrent.deudaId,
        },
        include: { categoria: true },
      }),
      this.prisma.recurrente.update({
        where: { recurrenteId: id },
        data: {
          proximaFecha: this.advanceDate(
            recurrent.proximaFecha,
            recurrent.periodicidad,
          ),
        },
        include: { categoria: true },
      }),
    ]);

    // Si era la última cuota, la deuda queda saldada y se pausa este recurrente
    if (recurrent.deudaId != null) {
      await this.deudasService.closeIfPaidOff(recurrent.deudaId);
    }

    return { movimiento: movement, recurrente: updatedRecurrent };
  }
}
