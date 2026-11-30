import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_V1_PREFIX } from '@repo/contracts';
import { addCommonOpenApiDocumentation } from '@/openapi/api-documentation.js';

export function configureApi(app: INestApplication): void {
  app.setGlobalPrefix(API_V1_PREFIX.slice(1));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('RozgarLocal API')
    .setDescription('RozgarLocal REST API. All routes are served under /api/v1.')
    .setVersion('1.0.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .build();
  const document = addCommonOpenApiDocumentation(SwaggerModule.createDocument(app, swaggerConfig));
  SwaggerModule.setup('docs', app, document, { useGlobalPrefix: true });
}
