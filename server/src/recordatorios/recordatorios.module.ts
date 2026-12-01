import { Module } from '@nestjs/common';
import { RecordatoriosService } from './recordatorios.service.js';
import { RecordatoriosController } from './recordatorios.controller.js';

@Module({
  providers: [RecordatoriosService],
  controllers: [RecordatoriosController],
})
export class RecordatoriosModule {}
