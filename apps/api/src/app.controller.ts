import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { AppService } from './app.service.js';
import { healthResponseSchema, type HealthResponse } from '@repo/contracts';
import { ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller()
@ApiTags('System')
@SkipThrottle()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiZodResponse(healthResponseSchema)
  getHealth(): HealthResponse {
    return { status: 'ok' };
  }
}
