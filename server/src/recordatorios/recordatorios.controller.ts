import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { RecordatoriosService } from './recordatorios.service.js';
import { CreateRecordatorioDto } from './dto/create-recordatorio.dto.js';
import { UpdateRecordatorioDto } from './dto/update-recordatorio.dto.js';

@Controller('recordatorios')
export class RecordatoriosController {
  private readonly recordatoriosService: RecordatoriosService;

  constructor(recordatoriosService: RecordatoriosService) {
    this.recordatoriosService = recordatoriosService;
  }

  // Crear recordatorio
  @Post()
  create(@Body() dto: CreateRecordatorioDto) {
    return this.recordatoriosService.create(dto);
  }

  // Obtener todos los recordatorios
  @Get()
  findAll() {
    return this.recordatoriosService.findAll();
  }

  // Pendientes de la campana (antes de ':id' para que no lo capture)
  @Get('pendientes')
  findPending() {
    return this.recordatoriosService.findPending();
  }

  // Obtener un recordatorio
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.recordatoriosService.findOne(id);
  }

  // Actualizar recordatorio
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRecordatorioDto,
  ) {
    return this.recordatoriosService.update(id, dto);
  }

  // Borrar recordatorio
  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.recordatoriosService.delete(id);
  }

  // Marcar como hecho: UNA_VEZ se borra, el resto avanza de fecha
  @Post(':id/hecho')
  markDone(@Param('id', ParseIntPipe) id: number) {
    return this.recordatoriosService.markDone(id);
  }
}
