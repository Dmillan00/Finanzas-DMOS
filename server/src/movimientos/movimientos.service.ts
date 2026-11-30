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

  private validarReglas(
    tipo: TipoMovimiento,
    base: number,
    categoria: Categoria | null,
    destino: number | null,
    deudaId: number | null,
  ) {
    if (deudaId != null && tipo !== TipoMovimiento.GASTO) {
      throw new BadRequestException('Solo un GASTO puede pagar una deuda');
    }

    if (tipo === TipoMovimiento.TRANSFERENCIA && destino == null) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo TRANSFERENCIA sin una cuenta destino`,
      );
    }

    if (tipo !== TipoMovimiento.TRANSFERENCIA && destino != null) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo ${tipo} con una cuenta destino`,
      );
    }
    if (tipo === TipoMovimiento.TRANSFERENCIA && base === destino) {
      throw new BadRequestException(
        `No se puede actuar sobre el movimiento de tipo TRANSFERENCIA con la misma cuenta base y cuenta destino`,
      );
    }

    if (tipo === TipoMovimiento.TRANSFERENCIA && categoria != null) {
      throw new BadRequestException(
        'Las transferencias no pueden tener categoria',
      );
    }

    if (tipo !== TipoMovimiento.TRANSFERENCIA) {
      if (categoria == null) {
        throw new BadRequestException(
          'La categoria es obligatoria para los tipos, excepto transferencia',
        );
      }
      if (categoria.tipo !== tipo) {
        throw new BadRequestException(
          'El tipo del movimiento debe coincidir con el tipo de la categoria',
        );
      }
    }
  }

  constructor(prisma: PrismaService, deudasService: DeudasService) {
    this.prisma = prisma;
    this.deudasService = deudasService;
  }

  //Crear Movimiento

  async createMovimiento(data: CreateMovimientoDto) {
    let categoria: Categoria | null = null;

    if (data.categoriaId != null) {
      categoria = await this.prisma.categoria.findUnique({
        where: { categoriaId: data.categoriaId },
      });
      if (!categoria) {
        throw new BadRequestException(
          `La categoria con ID ${data.categoriaId} no existe`,
        );
      }
    }

    this.validarReglas(
      data.tipo,
      data.cuentaBaseId,
      categoria,
      data.cuentaDestinoId ?? null,
      data.deudaId ?? null,
    );

    if (data.deudaId != null) {
      await this.deudasService.checkDebtPayment(data.deudaId, data.monto);
    }

    const fechaDate = data.fecha ? new Date(data.fecha) : undefined;
    const datosPrisma = { ...data, fecha: fechaDate };

    try {
      const movimiento = await this.prisma.movimiento.create({
        data: datosPrisma,
        include: { categoria: true },
      });
      if (data.deudaId != null) {
        await this.deudasService.closeIfPaidOff(data.deudaId);
      }
      return movimiento;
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

  //Obtener todos los movimientos
  async getMovimientos(year?: number, month?: number) {
    let where: Prisma.MovimientoWhereInput = {};

    if (month != undefined && year === undefined) {
      throw new BadRequestException('Se tiene que filtrar por mes y año');
    } else if (month != undefined && (month > 12 || month < 1)) {
      throw new BadRequestException('Ingresas un mes valido');
    }

    if (year != undefined) {
      const startMonth = month !== undefined ? month - 1 : 0;
      const endMonth = month !== undefined ? month : 0;
      const endYear = month !== undefined ? year : year + 1;
      let startDate = Date.UTC(year, startMonth, 1);
      let endDate = Date.UTC(endYear, endMonth, 1);

      where = { fecha: { gte: new Date(startDate), lt: new Date(endDate) } };
    }
    return this.prisma.movimiento.findMany({
      orderBy: [{ fecha: 'desc' }, { movimientoId: 'desc' }],
      where,
      include: { categoria: true },
    });
  }

  //Obtener movimiento por id
  async getMovimientoById(id: number) {
    const movimiento = await this.prisma.movimiento.findUnique({
      where: { movimientoId: id },
      include: { categoria: true },
    });

    if (!movimiento) {
      throw new NotFoundException(
        `El movimiento con ID ${id} no fue encontrado`,
      );
    }
    return movimiento;
  }

  //Actualizar movimiento

  async updateMovimiento(id: number, data: UpdateMovimientoDto) {
    const movimientoExistente = await this.prisma.movimiento.findUnique({
      where: { movimientoId: id },
    });

    if (!movimientoExistente) {
      throw new NotFoundException(
        `El movimiento con ID ${id} no fue encontrado`,
      );
    }

    const categoriaId =
      data.categoriaId !== undefined
        ? data.categoriaId
        : movimientoExistente.categoriaId;

    const destino =
      data.cuentaDestinoId !== undefined
        ? data.cuentaDestinoId
        : movimientoExistente.cuentaDestinoId;

    const deudaId =
      data.deudaId !== undefined ? data.deudaId : movimientoExistente.deudaId;

    let categoria: Categoria | null = null;

    if (categoriaId != null) {
      categoria = await this.prisma.categoria.findUnique({
        where: { categoriaId },
      });

      if (!categoria) {
        throw new BadRequestException(
          `La categoria con ID ${categoriaId} no existe`,
        );
      }
    }

    const base = data.cuentaBaseId ?? movimientoExistente.cuentaBaseId;

    if (data.tipo != undefined && data.tipo !== movimientoExistente.tipo) {
      throw new BadRequestException(
        `No se puede cambiar el tipo de movimiento de ${movimientoExistente.tipo} a ${data.tipo}`,
      );
    }
    this.validarReglas(
      movimientoExistente.tipo,
      base,
      categoria,
      destino,
      deudaId,
    );

    if (deudaId != null) {
      // Sin su importe antiguo: se sustituye por el nuevo
      await this.deudasService.checkDebtPayment(
        deudaId,
        data.monto ?? movimientoExistente.monto,
        id,
      );
    }

    const fechaDate = data.fecha ? new Date(data.fecha) : undefined;
    const datosPrisma = { ...data, fecha: fechaDate };

    try {
      const movimiento = await this.prisma.movimiento.update({
        where: { movimientoId: id },
        data: datosPrisma,
        include: { categoria: true },
      });
      if (deudaId != null) {
        await this.deudasService.closeIfPaidOff(deudaId);
      }
      return movimiento;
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

  //Borrar movimiento

  async deleteMovimiento(id: number) {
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
