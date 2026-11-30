import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeudasService } from '../deudas/deudas.service.js';
import { CreateMovimientoDto } from './dto/create-movimiento.dto.js';
import { UpdateMovimientoDto } from './dto/update-movimiento.dto.js';
import {
  Categoria,
  Prisma,
  TipoMovimiento,
} from '../generated/prisma/client.js';

@Injectable()
export class MovimientosService {
  private readonly prisma: PrismaService;
  private readonly deudasService: DeudasService;

  constructor(prisma: PrismaService, deudasService: DeudasService) {
    this.prisma = prisma;
    this.deudasService = deudasService;
  }

  // Categoría de un movimiento (400 si no existe)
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

  // Reglas entre tipo, cuentas, categoría y deuda
  private validateRules(
    type: TipoMovimiento,
    baseAccountId: number,
    category: Categoria | null,
    targetAccountId: number | null,
    debtId: number | null,
  ) {
    if (debtId != null && type !== TipoMovimiento.GASTO) {
      throw new BadRequestException('Solo un GASTO puede pagar una deuda');
    }

    if (type === TipoMovimiento.TRANSFERENCIA && targetAccountId == null) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo TRANSFERENCIA sin una cuenta destino`,
      );
    }

    if (type !== TipoMovimiento.TRANSFERENCIA && targetAccountId != null) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo ${type} con una cuenta destino`,
      );
    }
    if (
      type === TipoMovimiento.TRANSFERENCIA &&
      baseAccountId === targetAccountId
    ) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo TRANSFERENCIA con la misma cuenta base y cuenta destino`,
      );
    }

    if (type === TipoMovimiento.TRANSFERENCIA && category != null) {
      throw new BadRequestException(
        'Las transferencias no pueden tener categoria',
      );
    }

    if (type !== TipoMovimiento.TRANSFERENCIA) {
      if (category == null) {
        throw new BadRequestException(
          'La categoria es obligatoria para los tipos, excepto transferencia',
        );
      }
      if (category.tipo !== type) {
        throw new BadRequestException(
          'El tipo del movimiento debe coincidir con el tipo de la categoria',
        );
      }
    }
  }

  // Crear movimiento; si paga una deuda, comprueba y cierra si queda saldada
  async create(data: CreateMovimientoDto) {
    const category =
      data.categoriaId != null
        ? await this.findCategory(data.categoriaId)
        : null;

    this.validateRules(
      data.tipo,
      data.cuentaBaseId,
      category,
      data.cuentaDestinoId ?? null,
      data.deudaId ?? null,
    );

    if (data.deudaId != null) {
      await this.deudasService.checkDebtPayment(data.deudaId, data.monto);
    }

    const parsedDate = data.fecha ? new Date(data.fecha) : undefined;
    const prismaData = { ...data, fecha: parsedDate };

    try {
      const movement = await this.prisma.movimiento.create({
        data: prismaData,
        include: { categoria: true },
      });
      if (data.deudaId != null) {
        await this.deudasService.closeIfPaidOff(data.deudaId);
      }
      return movement;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException(
          `No se puede crear el movimiento porque la cuenta base, categoria, cuenta destino o deuda no existe`,
        );
      }
      throw error;
    }
  }

  // Obtener los movimientos, los más recientes primero (filtro por año y mes)
  async findAll(year?: number, month?: number) {
    let where: Prisma.MovimientoWhereInput = {};

    if (month != undefined && year === undefined) {
      throw new BadRequestException('Se tiene que filtrar por mes y año');
    } else if (month != undefined && (month > 12 || month < 1)) {
      throw new BadRequestException('Ingresa un mes válido');
    }

    if (year != undefined) {
      const startMonth = month !== undefined ? month - 1 : 0;
      const endMonth = month !== undefined ? month : 0;
      const endYear = month !== undefined ? year : year + 1;
      const startDate = Date.UTC(year, startMonth, 1);
      const endDate = Date.UTC(endYear, endMonth, 1);

      where = { fecha: { gte: new Date(startDate), lt: new Date(endDate) } };
    }
    return this.prisma.movimiento.findMany({
      orderBy: [{ fecha: 'desc' }, { movimientoId: 'desc' }],
      where,
      include: { categoria: true },
    });
  }

  // Obtener un movimiento (404 si no existe)
  async findOne(id: number) {
    const movement = await this.prisma.movimiento.findUnique({
      where: { movimientoId: id },
      include: { categoria: true },
    });

    if (!movement) {
      throw new NotFoundException(
        `El movimiento con ID ${id} no fue encontrado`,
      );
    }
    return movement;
  }

  // Actualizar movimiento: las reglas se validan sobre el estado final
  async update(id: number, data: UpdateMovimientoDto) {
    const existingMovement = await this.findOne(id);

    const categoryId =
      data.categoriaId !== undefined
        ? data.categoriaId
        : existingMovement.categoriaId;

    const targetAccountId =
      data.cuentaDestinoId !== undefined
        ? data.cuentaDestinoId
        : existingMovement.cuentaDestinoId;

    const debtId =
      data.deudaId !== undefined ? data.deudaId : existingMovement.deudaId;

    const category =
      categoryId != null ? await this.findCategory(categoryId) : null;

    const baseAccountId = data.cuentaBaseId ?? existingMovement.cuentaBaseId;

    if (data.tipo != undefined && data.tipo !== existingMovement.tipo) {
      throw new BadRequestException(
        `No se puede cambiar el tipo de movimiento de ${existingMovement.tipo} a ${data.tipo}`,
      );
    }
    this.validateRules(
      existingMovement.tipo,
      baseAccountId,
      category,
      targetAccountId,
      debtId,
    );

    if (debtId != null) {
      // Sin su importe antiguo: se sustituye por el nuevo
      await this.deudasService.checkDebtPayment(
        debtId,
        data.monto ?? existingMovement.monto,
        id,
      );
    }

    const parsedDate = data.fecha ? new Date(data.fecha) : undefined;
    const prismaData = { ...data, fecha: parsedDate };

    try {
      const movement = await this.prisma.movimiento.update({
        where: { movimientoId: id },
        data: prismaData,
        include: { categoria: true },
      });
      if (debtId != null) {
        await this.deudasService.closeIfPaidOff(debtId);
      }
      return movement;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El movimiento con ID ${id} no fue encontrado`,
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException(
          `No se puede actualizar el movimiento porque la cuenta base, categoria, cuenta destino o deuda no existe`,
        );
      }
      throw error;
    }
  }

  // Borrar movimiento
  async delete(id: number) {
    try {
      return await this.prisma.movimiento.delete({
        where: { movimientoId: id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El movimiento con ID ${id} no fue encontrado`,
        );
      }
      throw error;
    }
  }
}
