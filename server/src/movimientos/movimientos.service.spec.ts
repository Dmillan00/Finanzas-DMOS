import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { MovimientosService } from './movimientos.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DeudasService } from '../deudas/deudas.service.js';
import { TipoMovimiento } from '../generated/prisma/client.js';

describe('MovimientosService', () => {
  let service: MovimientosService;

  const prismaServiceMock = {
    movimiento: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    categoria: {
      findUnique: vi.fn(),
    },
  };

  const categoriaGasto = {
    categoriaId: 1,
    nombre: 'Comida',
    tipo: TipoMovimiento.GASTO,
  };
  const categoriaIngreso = {
    categoriaId: 2,
    nombre: 'Nomina',
    tipo: TipoMovimiento.INGRESO,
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MovimientosService,
        DeudasService,
        { provide: PrismaService, useValue: prismaServiceMock },
      ],
    }).compile();

    service = module.get<MovimientosService>(MovimientosService);
  });

  describe('create', () => {
    it('convierte fecha YYYY-MM-DD a Date al crear', async () => {
      const dto = {
        nombre: 'Nómina',
        monto: 1500,
        tipo: TipoMovimiento.INGRESO,
        cuentaBaseId: 1,
        categoriaId: 2,
        fecha: '2026-11-02',
      };
      prismaServiceMock.movimiento.create.mockResolvedValue({
        movimientoId: 1,
        ...dto,
      });

      await service.create(dto);

      expect(prismaServiceMock.movimiento.create).toHaveBeenCalledWith({
        data: { ...dto, fecha: new Date('2026-11-02') },
        include: { categoria: true },
      });
    });

    it.each([
      [
        'un GASTO tiene cuentaDestinoId',
        { tipo: TipoMovimiento.GASTO, categoriaId: 1, cuentaDestinoId: 2 },
      ],
      [
        'cuentaBase === cuentaDestino',
        { tipo: TipoMovimiento.TRANSFERENCIA, cuentaDestinoId: 1 },
      ],
      [
        'un INGRESO paga una deuda',
        { tipo: TipoMovimiento.INGRESO, categoriaId: 2, deudaId: 1 },
      ],
    ])('lanza BadRequestException si %s', async (_caso, campos) => {
      const dto = { nombre: 'Prueba', monto: 100, cuentaBaseId: 1, ...campos };

      await expect(service.create(dto)).rejects.toThrow(BadRequestException);
      expect(prismaServiceMock.movimiento.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('lanza BadRequestException si month es inválido (0)', async () => {
      await expect(service.findAll(2026, 0)).rejects.toThrow(
        BadRequestException,
      );
    });

    it.each([
      ['year y month', 10, Date.UTC(2026, 9, 1), Date.UTC(2026, 10, 1)],
      ['solo year', undefined, Date.UTC(2026, 0, 1), Date.UTC(2027, 0, 1)],
    ])('filtra por %s', async (_caso, month, desde, hasta) => {
      prismaServiceMock.movimiento.findMany.mockResolvedValue([]);

      await service.findAll(2026, month);

      expect(prismaServiceMock.movimiento.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { fecha: { gte: new Date(desde), lt: new Date(hasta) } },
        }),
      );
    });
  });

  describe('update', () => {
    const existenteGasto = {
      movimientoId: 1,
      tipo: TipoMovimiento.GASTO,
      cuentaBaseId: 1,
      cuentaDestinoId: null,
      categoriaId: 1,
    };

    const existenteTransferencia = {
      movimientoId: 2,
      tipo: TipoMovimiento.TRANSFERENCIA,
      cuentaBaseId: 1,
      cuentaDestinoId: 2,
      categoriaId: null,
    };

    it.each([
      [
        'la nueva categoría es de otro tipo',
        existenteGasto,
        { categoriaId: 2 },
      ],
      ['la nueva categoría no existe', existenteGasto, { categoriaId: 999 }],
      [
        'un GASTO recibe cuentaDestinoId',
        existenteGasto,
        { cuentaDestinoId: 2 },
      ],
      [
        'una TRANSFERENCIA recibe categoriaId',
        existenteTransferencia,
        { categoriaId: 1 },
      ],
    ])('lanza BadRequestException si %s', async (_caso, existente, cambios) => {
      prismaServiceMock.movimiento.findUnique.mockResolvedValue(existente);

      await expect(service.update(1, cambios)).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaServiceMock.movimiento.update).not.toHaveBeenCalled();
    });

    it('actualiza una TRANSFERENCIA sin categoría', async () => {
      const transferencia = {
        movimientoId: 2,
        tipo: TipoMovimiento.TRANSFERENCIA,
        cuentaBaseId: 1,
        cuentaDestinoId: 2,
        categoriaId: null,
      };
      const actualizado = { ...transferencia, nombre: 'Nuevo nombre' };
      prismaServiceMock.movimiento.findUnique.mockResolvedValue(transferencia);
      prismaServiceMock.movimiento.update.mockResolvedValue(actualizado);

      const resultado = await service.update(2, {
        nombre: 'Nuevo nombre',
      });

      expect(resultado).toEqual(actualizado);
    });

    it('convierte fecha YYYY-MM-DD a Date al actualizar', async () => {
      prismaServiceMock.movimiento.findUnique.mockResolvedValue(existenteGasto);
      prismaServiceMock.movimiento.update.mockResolvedValue(existenteGasto);

      await service.update(1, { fecha: '2026-11-02' });

      expect(prismaServiceMock.movimiento.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { fecha: new Date('2026-11-02') },
        }),
      );
    });

    it('no toca fecha al actualizar si no se envía', async () => {
      prismaServiceMock.movimiento.findUnique.mockResolvedValue(existenteGasto);
      prismaServiceMock.movimiento.update.mockResolvedValue(existenteGasto);

      await service.update(1, { nombre: 'Nuevo nombre' });

      const { data } = prismaServiceMock.movimiento.update.mock.calls[0][0];
      expect(data.fecha).toBeUndefined();
    });
  });
});
