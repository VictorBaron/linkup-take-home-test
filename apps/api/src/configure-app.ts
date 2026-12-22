import { BadRequestException, type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ApiExceptionFilter } from './shared/errors/api-exception.filter';

type ValidationIssues = Parameters<
  NonNullable<NonNullable<ConstructorParameters<typeof StandardSchemaValidationPipe>[0]>['exceptionFactory']>
>[0];

const describeIssues = (issues: ValidationIssues): string =>
  issues
    .map(({ path = [], message }) => {
      const field = path.map((segment) => String(typeof segment === 'object' ? segment.key : segment)).join('.');
      return field ? `${field}: ${message}` : message;
    })
    .join('; ');

export const configureApp = (app: INestApplication): INestApplication =>
  app
    .setGlobalPrefix('v1')
    .useGlobalPipes(
      new StandardSchemaValidationPipe({
        exceptionFactory: (issues) => new BadRequestException(describeIssues(issues)),
      }),
    )
    .useGlobalFilters(new ApiExceptionFilter())
    .enableShutdownHooks();
