import { PartialType } from '@nestjs/mapped-types';
import { CreateRecordatorioDto } from './create-recordatorio.dto.js';

// En PATCH, omitir un campo = no tocarlo
export class UpdateRecordatorioDto extends PartialType(CreateRecordatorioDto) {}
