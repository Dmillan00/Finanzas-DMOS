import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { MovimientosService } from './movimientos.service.js';
import { CreateMovimientoDto } from './dto/create-movimiento.dto.js';
import { UpdateMovimientoDto } from './dto/update-movimiento.dto.js';

@Controller('movimientos')
export class MovimientosController {
  private readonly movimientosService: MovimientosService;

  constructor(movimientosService: MovimientosService) {
    this.movimientosService = movimientosService;
  }

  // Crear movimiento
  @Post()
  create(@Body() dto: CreateMovimientoDto) {
    return this.movimientosService.create(dto);
  }

  // Obtener los movimientos (filtro opcional por año y mes)
  @Get()
  findAll(
    @Query('year', new ParseIntPipe({ optional: true })) year?: number,
    @Query('month', new ParseIntPipe({ optional: true })) month?: number,
  ) {
    return this.movimientosService.findAll(year, month);
  }

  // Obtener un movimiento
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.movimientosService.findOne(id);
  }

  // Actualizar movimiento
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMovimientoDto,
  ) {
    return this.movimientosService.update(id, dto);
  }

  // Borrar movimiento
  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.movimientosService.delete(id);
  }
}
