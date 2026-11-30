import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { TipoMovimiento } from '../../generated/prisma/client.js';

// Body para crear un movimiento. Las reglas entre campos están en el service
export class CreateMovimientoDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  // Siempre positivo: el tipo indica si suma o resta
  @IsNumber({
    maxDecimalPlaces: 2,
    allowInfinity: false,
    allowNaN: false,
  })
  @IsPositive()
  monto: number;

  @IsEnum(TipoMovimiento)
  tipo: TipoMovimiento;

  // Si no se envía, la BD pone la fecha actual
  @IsOptional()
  @IsDateString()
  fecha?: string;

  @IsOptional()
  @IsString()
  nota?: string;

  // Cuenta del movimiento (origen en una transferencia)
  @IsInt()
  cuentaBaseId: number;

  // Obligatoria salvo en transferencias
  @IsInt()
  @IsOptional()
  categoriaId?: number;

  // Solo en transferencias
  @IsInt()
  @IsOptional()
  cuentaDestinoId?: number;

  // Solo en un GASTO que paga una deuda
  @IsInt()
  @IsOptional()
  deudaId?: number;
}
