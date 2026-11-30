import { IsNumber, IsOptional, IsPositive } from 'class-validator';

// Sin monto se usa el del recurrente
export class RegistrarPagoDto {
  @IsOptional()
  @IsNumber({
    maxDecimalPlaces: 2,
    allowInfinity: false,
    allowNaN: false,
  })
  @IsPositive()
  monto?: number;
}
