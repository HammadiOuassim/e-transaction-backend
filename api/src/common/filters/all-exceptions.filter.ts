import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorResponse } from '../interfaces/api-error-response.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, error, message } = this.resolveException(exception);

    const body: ApiErrorResponse = {
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        {
          path: request.url,
          method: request.method,
          status,
          err: exception instanceof Error ? exception.stack : exception,
        },
        'Unhandled server error',
      );
    } else if (status >= HttpStatus.BAD_REQUEST) {
      this.logger.warn({ path: request.url, status, message }, 'Client error');
    }

    response.status(status).json(body);
  }

  private resolveException(exception: unknown): {
    status: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exResponse = exception.getResponse();

      if (typeof exResponse === 'string') {
        return {
          status,
          error: HttpStatus[status] ?? 'Error',
          message: exResponse,
        };
      }

      if (typeof exResponse === 'object' && exResponse !== null) {
        const payload = exResponse as Record<string, unknown>;
        return {
          status,
          error:
            typeof payload.error === 'string'
              ? payload.error
              : (HttpStatus[status] ?? 'Error'),
          message: this.normalizeMessage(payload.message, exception.message),
        };
      }

      return {
        status,
        error: HttpStatus[status] ?? 'Error',
        message: exception.message,
      };
    }

    if (exception instanceof Error) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        error: 'Internal Server Error',
        message: 'An unexpected error occurred',
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    };
  }

  private normalizeMessage(
    payloadMessage: unknown,
    fallback: string,
  ): string | string[] {
    if (typeof payloadMessage === 'string') {
      return payloadMessage;
    }
    if (Array.isArray(payloadMessage) && payloadMessage.every((m) => typeof m === 'string')) {
      return payloadMessage;
    }
    return fallback;
  }
}
