import { HttpException, PayloadTooLargeException, BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ErrorEnvelopeFilter } from '../src/common/error-envelope.filter';

interface Captured {
  status: number;
  body: { error: { code: string; message: string } };
}

function run(exception: unknown): Captured {
  const out = { status: 0, body: undefined as unknown as Captured['body'] };
  const res = {
    setHeader: () => res,
    status: (s: number) => ((out.status = s), res),
    json: (b: Captured['body']) => ((out.body = b), res),
  };
  const host = { switchToHttp: () => ({ getResponse: () => res }) };
  new ErrorEnvelopeFilter().catch(exception, host as never);
  return out;
}

describe('ErrorEnvelopeFilter body-parser failures', () => {
  // Nest 12 wraps body-parser errors in HttpExceptions carrying the parser's raw text.
  it('maps a code-less 413 HttpException to the generic message', () => {
    const { status, body } = run(new PayloadTooLargeException('request entity too large'));
    expect(status).toBe(413);
    expect(body.error).toEqual({ code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' });
  });

  it('maps a code-less 400 HttpException without quoting its text', () => {
    const { body } = run(new BadRequestException('Unexpected token s in secret-fragment'));
    expect(body.error).toEqual({ code: 'BAD_REQUEST', message: 'Malformed request body' });
  });

  it('keeps the message of a coded HttpException', () => {
    const { body } = run(new HttpException({ code: 'X', message: 'kept' }, 413));
    expect(body.error).toEqual({ code: 'X', message: 'kept' });
  });
});
