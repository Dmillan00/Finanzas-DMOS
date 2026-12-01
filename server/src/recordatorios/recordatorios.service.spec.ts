import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { RecordatoriosService } from './recordatorios.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  FrecuenciaRecordatorio,
  TipoMovimientoCategoria,
} from '../generated/prisma/client.js';

// Fecha UTC a medianoche desde [año, mes (0-11), día]
const utc = ([year, month, day]: readonly number[]) =>
  new Date(Date.UTC(year, month, day));

describe('RecordatoriosService', () => {
  let service: RecordatoriosService;

  const prismaServiceMock = {
    recordatorio: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    recurrente: {
      findMany: vi.fn(),
    },
  };

  const reminderBase = {
    recordatorioId: 1,
    nombre: 'Revisar seguro',
    mensaje: null,
    frecuencia: FrecuenciaRecordatorio.MENSUAL,
    proximaFecha: new Date(Date.UTC(2026, 8, 15)),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    // Hoy = 1 de diciembre de 2026 (mediodía, el mismo día en Madrid y UTC)
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecordatoriosService,
        { provide: PrismaService, useValue: prismaServiceMock },
      ],
    }).compile();

    service = module.get<RecordatoriosService>(RecordatoriosService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('markDone', () => {
    it('borra el recordatorio si es UNA_VEZ y no actualiza la fecha', async () => {
      const reminder = {
        ...reminderBase,
        frecuencia: FrecuenciaRecordatorio.UNA_VEZ,
      };
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminder);
      prismaServiceMock.recordatorio.delete.mockResolvedValue(reminder);

      const result = await service.markDone(1);

      expect(prismaServiceMock.recordatorio.delete).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
      });
      expect(prismaServiceMock.recordatorio.update).not.toHaveBeenCalled();
      expect(result).toEqual(reminder);
    });

    it('avanza hasta una fecha posterior a hoy si estaba atrasado', async () => {
      // 15 sep -> 15 oct -> 15 nov -> 15 dic (primera posterior al 1 dic)
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminderBase);
      prismaServiceMock.recordatorio.update.mockResolvedValue(reminderBase);

      await service.markDone(1);

      expect(prismaServiceMock.recordatorio.update).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
        data: expect.objectContaining({
          proximaFecha: new Date(Date.UTC(2026, 11, 15)),
        }),
      });
    });

    it('avanza una sola vez si la fecha ya era futura', async () => {
      const reminder = {
        ...reminderBase,
        frecuencia: FrecuenciaRecordatorio.SEMANAL,
        proximaFecha: new Date(Date.UTC(2026, 11, 10)),
      };
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminder);
      prismaServiceMock.recordatorio.update.mockResolvedValue(reminder);

      await service.markDone(1);

      expect(prismaServiceMock.recordatorio.update).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
        data: expect.objectContaining({
          proximaFecha: new Date(Date.UTC(2026, 11, 17)),
        }),
      });
    });

    it('si vence hoy, avanza a una fecha posterior a hoy', async () => {
      const reminder = {
        ...reminderBase,
        frecuencia: FrecuenciaRecordatorio.SEMANAL,
        proximaFecha: new Date(Date.UTC(2026, 11, 1)),
      };
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminder);
      prismaServiceMock.recordatorio.update.mockResolvedValue(reminder);

      await service.markDone(1);

      expect(prismaServiceMock.recordatorio.update).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
        data: expect.objectContaining({
          proximaFecha: new Date(Date.UTC(2026, 11, 8)),
        }),
      });
    });

    it('usa el día de Madrid: a las 23:30 UTC ya es el día siguiente', async () => {
      // 1 dic 23:30 UTC = 2 dic 00:30 en Madrid. Un semanal del 2 dic vence hoy
      vi.setSystemTime(new Date('2026-12-01T23:30:00Z'));
      const reminder = {
        ...reminderBase,
        frecuencia: FrecuenciaRecordatorio.SEMANAL,
        proximaFecha: new Date(Date.UTC(2026, 11, 2)),
      };
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminder);
      prismaServiceMock.recordatorio.update.mockResolvedValue(reminder);

      await service.markDone(1);

      expect(prismaServiceMock.recordatorio.update).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
        data: expect.objectContaining({
          proximaFecha: new Date(Date.UTC(2026, 11, 9)),
        }),
      });
    });

    it('lanza NotFoundException si no existe', async () => {
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(null);

      await expect(service.markDone(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findPending', () => {
    beforeEach(() => {
      prismaServiceMock.recordatorio.findMany.mockResolvedValue([]);
      prismaServiceMock.recurrente.findMany.mockResolvedValue([]);
    });

    it('pide los recordatorios con fecha menor o igual a hoy', async () => {
      await service.findPending();

      expect(prismaServiceMock.recordatorio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { proximaFecha: { lte: new Date(Date.UTC(2026, 11, 1)) } },
        }),
      );
    });

    it('pide los pagos GASTO activos con límite de hoy + 3 días', async () => {
      await service.findPending();

      expect(prismaServiceMock.recurrente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            tipo: TipoMovimientoCategoria.GASTO,
            activo: true,
            // 1 dic + 3 días = 4 dic (incluido); el 5 dic queda fuera
            proximaFecha: { lte: new Date(Date.UTC(2026, 11, 4)) },
          },
        }),
      );
    });

    it('el límite de 3 días también sigue el día de Madrid', async () => {
      vi.setSystemTime(new Date('2026-12-01T23:30:00Z'));

      await service.findPending();

      // Hoy en Madrid es el 2 dic, así que el límite es el 5 dic
      expect(prismaServiceMock.recurrente.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            proximaFecha: { lte: new Date(Date.UTC(2026, 11, 5)) },
          }),
        }),
      );
    });

    it('devuelve recordatorios y pagos tal cual los da la BD', async () => {
      const payment = { recurrenteId: 7, nombre: 'Alquiler' };
      prismaServiceMock.recordatorio.findMany.mockResolvedValue([reminderBase]);
      prismaServiceMock.recurrente.findMany.mockResolvedValue([payment]);

      const result = await service.findPending();

      expect(result).toEqual({
        recordatorios: [reminderBase],
        pagos: [payment],
      });
    });
  });

  describe('avance de fecha (markDone)', () => {
    it.each([
      ['SEMANAL suma 7 días', 'SEMANAL', [2026, 11, 10], [2026, 11, 17]],
      ['SEMANAL cruza de mes', 'SEMANAL', [2026, 11, 28], [2027, 0, 4]],
      ['MENSUAL suma un mes', 'MENSUAL', [2026, 11, 15], [2027, 0, 15]],
      [
        'MENSUAL recorta 31 ene a 28 feb',
        'MENSUAL',
        [2027, 0, 31],
        [2027, 1, 28],
      ],
      [
        'MENSUAL recorta 31 ene a 29 feb (bisiesto)',
        'MENSUAL',
        [2028, 0, 31],
        [2028, 1, 29],
      ],
      [
        'MENSUAL no recupera el día tras un mes corto',
        'MENSUAL',
        [2027, 1, 28],
        [2027, 2, 28],
      ],
      ['ANUAL suma un año', 'ANUAL', [2027, 5, 10], [2028, 5, 10]],
      ['ANUAL recorta 29 feb a 28', 'ANUAL', [2028, 1, 29], [2029, 1, 28]],
    ] as const)('%s', async (_caso, frequency, from, expected) => {
      // Todas las fechas de origen son posteriores a hoy (1 dic 2026): avanza una vez
      const reminder = {
        ...reminderBase,
        frecuencia: FrecuenciaRecordatorio[frequency],
        proximaFecha: utc(from),
      };
      prismaServiceMock.recordatorio.findUnique.mockResolvedValue(reminder);
      prismaServiceMock.recordatorio.update.mockResolvedValue(reminder);

      await service.markDone(1);

      expect(prismaServiceMock.recordatorio.update).toHaveBeenCalledWith({
        where: { recordatorioId: 1 },
        data: expect.objectContaining({
          proximaFecha: utc(expected),
        }),
      });
    });
  });

  describe('cambio de día en Madrid (findPending)', () => {
    beforeEach(() => {
      prismaServiceMock.recordatorio.findMany.mockResolvedValue([]);
      prismaServiceMock.recurrente.findMany.mockResolvedValue([]);
    });

    it.each([
      ['invierno, aún el mismo día', '2026-12-01T22:30:00Z', [2026, 11, 1]],
      [
        'invierno, ya es el día siguiente',
        '2026-12-01T23:30:00Z',
        [2026, 11, 2],
      ],
      ['verano, aún el mismo día', '2026-06-30T21:30:00Z', [2026, 5, 30]],
      ['verano, ya es el día siguiente', '2026-06-30T22:30:00Z', [2026, 6, 1]],
      ['cambio de año', '2026-12-31T23:30:00Z', [2027, 0, 1]],
    ] as const)('%s', async (_caso, now, expectedToday) => {
      vi.setSystemTime(new Date(now));

      await service.findPending();

      expect(prismaServiceMock.recordatorio.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            proximaFecha: { lte: utc(expectedToday) },
          },
        }),
      );
    });
  });
});
