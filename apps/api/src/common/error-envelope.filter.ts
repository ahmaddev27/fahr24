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
  413: 'PAYLOAD_TOO_LARGE',
  429: 'RATE_LIMITED',
};

const CLIENT_ERROR_MESSAGES: Record<number, string> = {
  400: 'Malformed request body',
  413: 'Request body too large',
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
  // Our own errors always carry a code; a code-less 400/413 is a body-parser failure (Nest 12 wraps
  // it in an HttpException) whose text can quote the body or differ per parser version.
  const generic = CLIENT_ERROR_MESSAGES[status];
  if (generic !== undefined && typeof parsed.code !== 'string')
    return { code: DEFAULT_CODES[status]!, message: generic };
  return {
    code: typeof parsed.code === 'string' ? parsed.code : (DEFAULT_CODES[status] ?? 'HTTP_ERROR'),
    message: typeof parsed.message === 'string' ? parsed.message : exception.message,
    ...(parsed.details === undefined ? {} : { details: parsed.details }),
  };
}

/** body-parser errors are plain Errors carrying a 4xx `status`; anything else is a server fault. */
function clientErrorStatus(exception: unknown): number | undefined {
  if (exception instanceof HttpException || typeof exception !== 'object' || exception === null)
    return undefined;
  const status = (exception as { status?: unknown }).status;
  const known = typeof status === 'number' && status in CLIENT_ERROR_MESSAGES;
  return known ? status : undefined;
}

@Catch()
export class ErrorEnvelopeFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorEnvelopeFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const requestId = randomUUID();
    const isHttp = exception instanceof HttpException;
    const clientStatus = clientErrorStatus(exception);
    const status = isHttp
      ? exception.getStatus()
      : (clientStatus ?? HttpStatus.INTERNAL_SERVER_ERROR);
    const error = isHttp
      ? describe(exception)
      : clientStatus
        ? { code: DEFAULT_CODES[clientStatus]!, message: CLIENT_ERROR_MESSAGES[clientStatus]! }
        : { code: 'INTERNAL_ERROR', message: 'Internal server error' };
    if (!isHttp && !clientStatus)
      this.logger.error(
        'Unhandled error requestId=' + requestId + ' type=' + (exception as Error)?.name,
      );
    const envelope: ErrorEnvelope = { error, requestId };
    res.setHeader('x-request-id', requestId);
    res.status(status).json(envelope);
  }
}
