import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import type { ZodType } from 'zod';

/** A DTO class opts into validation by exposing a static Zod schema. */
export interface SchemaDto {
  schema: ZodType;
}

function hasSchema(metatype: unknown): metatype is SchemaDto {
  return typeof metatype === 'function' && 'schema' in metatype;
}

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (!hasSchema(metadata.metatype)) return value;
    const result = metadata.metatype.schema.safeParse(value);
    if (result.success) return result.data;
    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      message: 'Request validation failed',
      details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
}
