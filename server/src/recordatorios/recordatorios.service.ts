import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRecordatorioDto } from './dto/create-recordatorio.dto.js';
import { UpdateRecordatorioDto } from './dto/update-recordatorio.dto.js';
import {
  FrecuenciaRecordatorio,
  Prisma,
  TipoMovimientoCategoria,
} from '../generated/prisma/client.js';

// Días de antelación con los que avisan los pagos recurrentes
const PAYMENT_NOTICE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RecordatoriosService {
  private readonly prisma: PrismaService;

  constructor(prisma: PrismaService) {
    this.prisma = prisma;
  }

  // "Hoy" como medianoche UTC del día que es ahora en Madrid.
  // Las fechas se guardan como medianoche UTC, así que se comparan igual.
  private todayMadrid(): Date {
    // 'en-CA' formatea como yyyy-mm-dd
    const text = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Madrid',
    }).format(new Date());
    const [year, month, day] = text.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  // Avanza una vez según la frecuencia. Semanal: +7 días. Mensual/anual:
  // +1 mes/año con el día recortado al último del mes (29-31).
  // UNA_VEZ no avanza (se borra al marcarlo hecho).
  private advanceDate(date: Date, frequency: FrecuenciaRecordatorio): Date {
    if (frequency === FrecuenciaRecordatorio.SEMANAL) {
      return new Date(date.getTime() + 7 * DAY_MS);
    }

    let year = date.getUTCFullYear();
    let month = date.getUTCMonth();
    const day = date.getUTCDate();

    if (frequency === FrecuenciaRecordatorio.MENSUAL) {
      month += 1;
    }

    if (frequency === FrecuenciaRecordatorio.ANUAL) {
      year += 1;
    }

    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
  }

  // Crear recordatorio
  async create(data: CreateRecordatorioDto) {
    return this.prisma.recordatorio.create({
      data: { ...data, proximaFecha: new Date(data.proximaFecha) },
    });
  }

  // Obtener todos, el de fecha más próxima primero
  async findAll() {
    return this.prisma.recordatorio.findMany({
      orderBy: [{ proximaFecha: 'asc' }, { recordatorioId: 'desc' }],
    });
  }

  // Obtener un recordatorio (404 si no existe)
  async findOne(id: number) {
    const reminder = await this.prisma.recordatorio.findUnique({
      where: { recordatorioId: id },
    });

    if (!reminder) {
      throw new NotFoundException(
        `El recordatorio con ID ${id} no fue encontrado`,
      );
    }
    return reminder;
  }

  // Actualizar recordatorio
  async update(id: number, data: UpdateRecordatorioDto) {
    const parsedDate = data.proximaFecha
      ? new Date(data.proximaFecha)
      : undefined;

    try {
      return await this.prisma.recordatorio.update({
        where: { recordatorioId: id },
        data: { ...data, proximaFecha: parsedDate },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El recordatorio con ID ${id} no fue encontrado`,
        );
      }
      throw error;
    }
  }

  // Borrar recordatorio
  async delete(id: number) {
    try {
      return await this.prisma.recordatorio.delete({
        where: { recordatorioId: id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `El recordatorio con ID ${id} no fue encontrado`,
        );
      }
      throw error;
    }
  }

  // Hecho: UNA_VEZ se borra; el resto avanza hasta una fecha posterior a hoy
  async markDone(id: number) {
    const reminder = await this.findOne(id);

    if (reminder.frecuencia === FrecuenciaRecordatorio.UNA_VEZ) {
      return this.delete(id);
    }

    const today = this.todayMadrid();
    let nextDate = reminder.proximaFecha;

    // El do-while avanza al menos una vez, aunque la fecha ya sea futura
    do {
      nextDate = this.advanceDate(nextDate, reminder.frecuencia);
    } while (nextDate <= today);

    return this.update(id, { proximaFecha: nextDate.toISOString() });
  }

  // Lo que muestra la campana: recordatorios con fecha <= hoy y pagos
  // recurrentes de GASTO activos que vencen en 3 días o menos (incluye vencidos)
  async findPending() {
    const today = this.todayMadrid();
    const paymentLimit = new Date(
      today.getTime() + PAYMENT_NOTICE_DAYS * DAY_MS,
    );

    const [recordatorios, pagos] = await Promise.all([
      this.prisma.recordatorio.findMany({
        where: { proximaFecha: { lte: today } },
        orderBy: [{ proximaFecha: 'asc' }, { recordatorioId: 'asc' }],
      }),
      this.prisma.recurrente.findMany({
        where: {
          tipo: TipoMovimientoCategoria.GASTO,
          activo: true,
          proximaFecha: { lte: paymentLimit },
        },
        orderBy: [{ proximaFecha: 'asc' }, { recurrenteId: 'asc' }],
        include: { categoria: true },
      }),
    ]);

    return { recordatorios, pagos };
  }
}
