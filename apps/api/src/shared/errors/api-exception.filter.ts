import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ApiError } from '@repo/contracts';
import type { Response } from 'express';
import { DomainError, NotFoundError } from './domain-error';

interface ErrorResponse {
  status: number;
  body: ApiError;
}

const toErrorResponse = (error: unknown): ErrorResponse => {
  if (error instanceof NotFoundError) {
    return { status: HttpStatus.NOT_FOUND, body: { code: error.code, message: error.message } };
  }
  if (error instanceof DomainError) {
    return { status: HttpStatus.UNPROCESSABLE_ENTITY, body: { code: error.code, message: error.message } };
  }
  if (error instanceof HttpException && error.getStatus() < HttpStatus.INTERNAL_SERVER_ERROR) {
    return { status: error.getStatus(), body: { code: 'invalid_request', message: error.message } };
  }
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { code: 'internal_error', message: 'Internal server error' },
  };
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const { status, body } = toErrorResponse(error);
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) this.logger.error(error);

    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }
}
