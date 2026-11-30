import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateRecurrenteDto } from './create-recurrente.dto.js';

// Todos los campos son opcionales; el tipo no se puede cambiar
export class UpdateRecurrenteDto extends PartialType(
  OmitType(CreateRecurrenteDto, ['tipo']),
) {}
