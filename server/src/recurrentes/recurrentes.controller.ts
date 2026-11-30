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
import { RecurrentesService } from './recurrentes.service.js';
import { CreateRecurrenteDto } from './dto/create-recurrente.dto.js';
import { UpdateRecurrenteDto } from './dto/update-recurrente.dto.js';
import { RegistrarPagoDto } from './dto/registrar-pago.dto.js';

@Controller('recurrentes')
export class RecurrentesController {
  private readonly recurrentesService: RecurrentesService;

  constructor(recurrentesService: RecurrentesService) {
    this.recurrentesService = recurrentesService;
  }

  // Crear recurrente
  @Post()
  create(@Body() dto: CreateRecurrenteDto) {
    return this.recurrentesService.create(dto);
  }

  // Obtener todos los recurrentes
  @Get()
  findAll() {
    return this.recurrentesService.findAll();
  }

  // Resumen con los totales (antes de ':id' para que no lo capture)
  @Get('resumen')
  findSummary() {
    return this.recurrentesService.findSummary();
  }

  // Obtener un recurrente
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.recurrentesService.findOne(id);
  }

  // Actualizar recurrente
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRecurrenteDto,
  ) {
    return this.recurrentesService.update(id, dto);
  }

  // Borrar recurrente
  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.recurrentesService.delete(id);
  }

  // Registrar el pago (o cobro) de un recurrente
  @Post(':id/registrarPago')
  registerPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarPagoDto,
  ) {
    return this.recurrentesService.registerPayment(id, dto);
  }
}
