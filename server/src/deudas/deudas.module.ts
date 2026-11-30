import { Module } from '@nestjs/common';
import { DeudasService } from './deudas.service.js';
import { DeudasController } from './deudas.controller.js';

@Module({
  providers: [DeudasService],
  controllers: [DeudasController],
  exports: [DeudasService],
})
export class DeudasModule {}
