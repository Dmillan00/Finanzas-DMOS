import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { RecurrentesService } from './recurrentes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeudasService } from '../deudas/deudas.service.js';
import {
  Periodicidad,
  Prisma,
  TipoMovimientoCategoria,
} from '../generated/prisma/client.js';

describe('RecurrentesService', () => {
  let service: RecurrentesService;

  const prismaServiceMock = {
    recurrente: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    categoria: {
      findUnique: vi.fn(),
    },
    movimiento: {
      create: vi.fn(),
      aggregate: vi.fn(),
    },
    deuda: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const categoriaGasto = {
    categoriaId: 1,
    nombre: 'Gimnasio',
    tipo: TipoMovimientoCategoria.GASTO,
  };
  const categoriaIngreso = {
    categoriaId: 2,
    nombre: 'Nomina',
    tipo: TipoMovimientoCategoria.INGRESO,
  };

  const recurrenteBase = {
    recurrenteId: 1,
    nombre: 'Gimnasio',
    monto: 29.99,
    tipo: TipoMovimientoCategoria.GASTO,
    periodicidad: Periodicidad.MENSUAL,
    proximaFecha: new Date(Date.UTC(2026, 0, 31)),
    esSuscripcion: false,
    activo: true,
    deudaId: 5,
    cuentaId: 1,
    categoriaId: 1,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    // 1 = categoría de GASTO, 2 = de INGRESO, cualquier otro id no existe
    prismaServiceMock.categoria.findUnique.mockImplementation(
      ({ where }: { where: { categoriaId: number } }) =>
        Promise.resolve(
          [categoriaGasto, categoriaIngreso].find(
            (c) => c.categoriaId === where.categoriaId,
          ) ?? null,
        ),
    );

    // Deuda 5: 3000 € con 250 € pagados → quedan 2750 €
    prismaServiceMock.deuda.findUnique.mockResolvedValue({
      deudaId: 5,
      montoTotal: 3000,
    });
    prismaServiceMock.movimiento.aggregate.mockResolvedValue({
      _sum: { monto: new Prisma.Decimal(250) },
    });

    // La transacción en forma de array: resuelve las operaciones en orden
    prismaServiceMock.$transaction.mockImplementation((ops: unknown[]) =>
      Promise.all(ops),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecurrentesService,
        DeudasService,
        { provide: PrismaService, useValue: prismaServiceMock },
      ],
    }).compile();

    service = module.get<RecurrentesService>(RecurrentesService);
  });

  describe('create', () => {
    const dto = {
      nombre: 'Gimnasio',
      monto: 29.99,
      periodicidad: Periodicidad.MENSUAL,
      proximaFecha: '2026-12-05',
      cuentaId: 1,
    };

    it.each([
      [
        'el tipo no coincide con la categoría',
        { tipo: TipoMovimientoCategoria.INGRESO, categoriaId: 1 },
      ],
      [
        'un INGRESO tiene deuda',
        { tipo: TipoMovimientoCategoria.INGRESO, categoriaId: 2, deudaId: 1 },
      ],
    ])('lanza BadRequestException si %s', async (_caso, campos) => {
      await expect(service.create({ ...dto, ...campos })).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaServiceMock.recurrente.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('sin categoriaId ni deudaId en el PATCH, conserva los de la BD', async () => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue(recurrenteBase);
      prismaServiceMock.recurrente.update.mockResolvedValue(recurrenteBase);

      await service.update(1, { monto: 32.5 });

      expect(prismaServiceMock.categoria.findUnique).toHaveBeenCalledWith({
        where: { categoriaId: recurrenteBase.categoriaId },
      });
      expect(prismaServiceMock.recurrente.update).toHaveBeenCalledWith({
        where: { recurrenteId: 1 },
        data: { monto: 32.5, proximaFecha: undefined },
        include: { categoria: true },
      });
    });
  });

  describe('update al reactivar', () => {
    beforeEach(() => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue({
        ...recurrenteBase,
        activo: false,
      });
    });

    it('lanza BadRequestException si la deuda está saldada', async () => {
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: new Prisma.Decimal(3000) },
      });

      await expect(service.update(1, { activo: true })).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaServiceMock.recurrente.update).not.toHaveBeenCalled();
    });

    it('reactiva si a la deuda le queda pendiente', async () => {
      await service.update(1, { activo: true });

      expect(prismaServiceMock.recurrente.update).toHaveBeenCalled();
    });
  });

  describe('findSummary', () => {
    it('suma las suscripciones al mes con las anuales ÷ 12', async () => {
      prismaServiceMock.recurrente.findMany.mockResolvedValue([
        { monto: 13.99, periodicidad: Periodicidad.MENSUAL },
        { monto: 49.9, periodicidad: Periodicidad.ANUAL },
      ]);

      const resultado = await service.findSummary();

      // 13,99 + 49,90 / 12 = 18,148… → 18,15
      expect(resultado.suscripcionesMes).toBe('18.15');
    });
  });

  describe('registerPayment', () => {
    it('lanza BadRequestException si está pausado y no crea nada', async () => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue({
        ...recurrenteBase,
        activo: false,
      });

      await expect(service.registerPayment(1)).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaServiceMock.$transaction).not.toHaveBeenCalled();
    });

    it.each([
      [
        'MENSUAL del 31 de enero pasa al 28 de febrero',
        Periodicidad.MENSUAL,
        Date.UTC(2026, 0, 31),
        Date.UTC(2026, 1, 28),
      ],
      [
        'ANUAL del 29 de febrero pasa al 28 de febrero del año siguiente',
        Periodicidad.ANUAL,
        Date.UTC(2028, 1, 29),
        Date.UTC(2029, 1, 28),
      ],
    ])('%s', async (_caso, periodicidad, desde, esperada) => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue({
        ...recurrenteBase,
        periodicidad,
        proximaFecha: new Date(desde),
      });

      await service.registerPayment(1);

      expect(prismaServiceMock.movimiento.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tipo: TipoMovimientoCategoria.GASTO,
            cuentaBaseId: 1,
            deudaId: 5,
          }),
        }),
      );
      expect(prismaServiceMock.recurrente.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { proximaFecha: new Date(esperada) },
        }),
      );
    });

    it('usa el monto del body si viene (nómina variable)', async () => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue(recurrenteBase);

      await service.registerPayment(1, { monto: 1543.2 });

      expect(prismaServiceMock.movimiento.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ monto: 1543.2 }),
        }),
      );
    });

    it('lanza BadRequestException si el pago supera lo pendiente de la deuda', async () => {
      prismaServiceMock.recurrente.findUnique.mockResolvedValue(recurrenteBase);

      await expect(service.registerPayment(1, { monto: 2800 })).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaServiceMock.$transaction).not.toHaveBeenCalled();
    });
  });
});
