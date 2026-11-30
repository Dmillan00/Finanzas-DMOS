import { Module } from '@nestjs/common';
import { MovimientosService } from './movimientos.service.js';
import { MovimientosController } from './movimientos.controller.js';
import { DeudasModule } from '../deudas/deudas.module.js';

@Module({
  imports: [DeudasModule],
  providers: [MovimientosService],
  controllers: [MovimientosController],
})
export class MovimientosModule {}
