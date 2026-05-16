import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { sanitizeLogBody } from '../../common/utils/sanitize-log-body.util';

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggerInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const url = request.url;
    const query = request.query;
    const body = sanitizeLogBody(request.body);

    const logMessage = {
      message: `${method} ${url} REQUEST`,
      query,
      body,
    };

    this.logger.log(JSON.stringify(logMessage));

    return next.handle();
  }
}
