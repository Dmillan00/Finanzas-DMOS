import { Module } from '@nestjs/common';
import { RecurrentesService } from './recurrentes.service.js';
import { RecurrentesController } from './recurrentes.controller.js';
import { DeudasModule } from '../deudas/deudas.module.js';

@Module({
  imports: [DeudasModule],
  providers: [RecurrentesService],
  controllers: [RecurrentesController]
})
export class RecurrentesModule {}
