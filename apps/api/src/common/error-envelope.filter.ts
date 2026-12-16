import { randomUUID } from 'node:crypto';
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { ErrorEnvelope } from '@fahr24/contracts';
import type { Response } from 'express';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

interface ErrorBody {
  code?: unknown;
  message?: unknown;
  details?: unknown;
}

function describe(exception: HttpException): ErrorEnvelope['error'] {
  const status = exception.getStatus();
  const body = exception.getResponse();
  const parsed: ErrorBody = typeof body === 'object' && body !== null ? body : {};
  return {
    code: typeof parsed.code === 'string' ? parsed.code : (DEFAULT_CODES[status] ?? 'HTTP_ERROR'),
    message: typeof parsed.message === 'string' ? parsed.message : exception.message,
    ...(parsed.details === undefined ? {} : { details: parsed.details }),
  };
}

@Catch()
export class ErrorEnvelopeFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorEnvelopeFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const requestId = randomUUID();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const error = isHttp
      ? describe(exception)
      : { code: 'INTERNAL_ERROR', message: 'Internal server error' };
    if (!isHttp)
      this.logger.error(
        'Unhandled error requestId=' + requestId + ' type=' + (exception as Error)?.name,
      );
    const envelope: ErrorEnvelope = { error, requestId };
    res.setHeader('x-request-id', requestId);
    res.status(status).json(envelope);
  }
}
