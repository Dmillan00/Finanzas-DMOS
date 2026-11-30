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
import { DeudasService } from './deudas.service.js';
import { CreateDeudaDto } from './dto/create-deuda.dto.js';
import { UpdateDeudaDto } from './dto/update-deuda.dto.js';

@Controller('deudas')
export class DeudasController {
  private readonly deudasService: DeudasService;

  constructor(deudasService: DeudasService) {
    this.deudasService = deudasService;
  }

  //Crear deuda
  @Post()
  create(@Body() dto: CreateDeudaDto) {
    return this.deudasService.create(dto);
  }

  //Obtener todas las deudas
  @Get()
  findAll() {
    return this.deudasService.findAll();
  }

  // Resumen con los totales (antes de ':id' para que no lo capture)
  @Get('resumen')
  findSummary() {
    return this.deudasService.findSummary();
  }

  //Obtener una deuda
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.deudasService.findOne(id);
  }

  //Actualizar deuda
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDeudaDto) {
    return this.deudasService.update(id, dto);
  }

  //Borrar deuda
  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.deudasService.delete(id);
  }
}
