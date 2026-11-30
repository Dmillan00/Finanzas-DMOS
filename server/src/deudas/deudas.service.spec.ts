import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { DeudasService } from './deudas.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

describe('DeudasService', () => {
  let service: DeudasService;

  const prismaServiceMock = {
    deuda: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    movimiento: {
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    recurrente: {
      updateMany: vi.fn(),
    },
  };

  const deuda = {
    deudaId: 1,
    nombre: 'Préstamo coche',
    montoTotal: new Prisma.Decimal(3000),
    nota: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeudasService,
        { provide: PrismaService, useValue: prismaServiceMock },
      ],
    }).compile();

    service = module.get<DeudasService>(DeudasService);
  });

  describe('findOne', () => {
    it('pendiente = montoTotal − suma de pagos', async () => {
      prismaServiceMock.deuda.findUnique.mockResolvedValue(deuda);
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: new Prisma.Decimal(250) },
      });

      const resultado = await service.findOne(1);

      expect(resultado.pagado.toString()).toBe('250');
      expect(resultado.pendiente.toString()).toBe('2750');
    });

    it('sin pagos, pendiente = montoTotal', async () => {
      prismaServiceMock.deuda.findUnique.mockResolvedValue(deuda);
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: null },
      });

      const resultado = await service.findOne(1);

      expect(resultado.pagado.toString()).toBe('0');
      expect(resultado.pendiente.toString()).toBe('3000');
    });
  });

  describe('findAll', () => {
    it('reparte las sumas por deuda y deja a 0 la que no tiene pagos', async () => {
      prismaServiceMock.deuda.findMany.mockResolvedValue([
        { ...deuda, deudaId: 2 },
        deuda,
      ]);
      prismaServiceMock.movimiento.groupBy.mockResolvedValue([
        { deudaId: 1, _sum: { monto: new Prisma.Decimal(250) } },
      ]);

      const resultado = await service.findAll();

      expect(resultado.map((d) => d.pagado.toString())).toEqual(['0', '250']);
      expect(prismaServiceMock.movimiento.aggregate).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    beforeEach(() => {
      prismaServiceMock.deuda.update.mockResolvedValue(deuda);
      prismaServiceMock.deuda.findUnique.mockResolvedValue(deuda);
    });

    it('si queda saldada, pausa sus recurrentes', async () => {
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: new Prisma.Decimal(3000) },
      });

      await service.update(1, { montoTotal: 3000 });

      expect(prismaServiceMock.recurrente.updateMany).toHaveBeenCalledWith({
        where: { deudaId: 1, activo: true },
        data: { activo: false },
      });
    });

    it('si queda pendiente, no toca los recurrentes', async () => {
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: new Prisma.Decimal(250) },
      });

      await service.update(1, { montoTotal: 3000 });

      expect(prismaServiceMock.recurrente.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('checkDebtPayment', () => {
    it('lanza BadRequestException (no 404) si la deuda no existe', async () => {
      prismaServiceMock.deuda.findUnique.mockResolvedValue(null);

      await expect(service.checkDebtPayment(9, 10)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('al editar un pago, no cuenta su importe antiguo', async () => {
      prismaServiceMock.deuda.findUnique.mockResolvedValue(deuda);
      prismaServiceMock.movimiento.aggregate.mockResolvedValue({
        _sum: { monto: null },
      });

      await service.checkDebtPayment(1, 3000, 7);

      expect(prismaServiceMock.movimiento.aggregate).toHaveBeenCalledWith({
        where: { deudaId: 1, movimientoId: { not: 7 } },
        _sum: { monto: true },
      });
    });
  });

  describe('delete', () => {
    it('lanza ConflictException si tiene pagos o recurrentes (P2003)', async () => {
      const errorP2003 = new Prisma.PrismaClientKnownRequestError('FK', {
        code: 'P2003',
        clientVersion: '7.0.0',
      });
      prismaServiceMock.deuda.delete.mockRejectedValue(errorP2003);

      await expect(service.delete(1)).rejects.toThrow(ConflictException);
    });
  });
});
