import { PartialType } from '@nestjs/mapped-types';
import { CreateMovimientoDto } from './create-movimiento.dto.js';

// Todos los campos opcionales (PATCH). El tipo no se puede cambiar
export class UpdateMovimientoDto extends PartialType(CreateMovimientoDto) {}
