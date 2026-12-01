import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { FrecuenciaRecordatorio } from '../../generated/prisma/enums.js';

// Datos para crear un recordatorio. Solo cuenta el día de proximaFecha
export class CreateRecordatorioDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsOptional()
  @IsString()
  mensaje?: string;

  @IsEnum(FrecuenciaRecordatorio)
  frecuencia: FrecuenciaRecordatorio;

  @IsDateString()
  proximaFecha: string;
}
