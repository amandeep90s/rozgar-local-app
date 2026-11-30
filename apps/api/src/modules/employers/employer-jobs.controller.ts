import {
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  employerJobCreateSchema,
  employerJobsQuerySchema,
  employerJobUpdateSchema,
  applicationPageQuerySchema,
  updateApplicationStatusSchema,
  employerJobResponseSchema,
  employerJobListResponseSchema,
  employerApplicationListResponseSchema,
  applicationResponseSchema,
  type EmployerJobCreate,
  type EmployerJobsQuery,
  type EmployerJobUpdate,
  type UpdateApplicationStatus,
} from '@repo/contracts';
import type { EmployerRequest } from '@/modules/employers/employer-context.js';
import { EmployerAuthGuard } from '@/modules/employers/guards/employer-auth.guard.js';
import { EmployerJobsService } from '@/modules/employers/services/employer-jobs.service.js';
import { ApplicationService } from '@/modules/applications/application.service.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller()
@ApiTags('Employer jobs and applications')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(EmployerAuthGuard)
export class EmployerJobsController {
  constructor(
    private readonly jobs: EmployerJobsService,
    private readonly applications: ApplicationService,
  ) {}

  @Post('jobs')
  @ApiZodResponse(employerJobResponseSchema, 201)
  @Header('Cache-Control', 'no-store')
  create(
    @Req() request: EmployerRequest,
    @ApiValidatedBody(employerJobCreateSchema) input: EmployerJobCreate,
  ) {
    return this.jobs.create(request.user.id, input);
  }

  @Get('employers/me/jobs')
  @ApiZodResponse(employerJobListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(
    @Req() request: EmployerRequest,
    @ApiValidatedQuery(employerJobsQuerySchema) query: EmployerJobsQuery,
  ) {
    return this.jobs.list(request.user.id, query);
  }

  @Get('employers/me/jobs/:id')
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  findById(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.jobs.findById(request.user.id, id);
  }

  @Patch('jobs/:id')
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  update(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(employerJobUpdateSchema) input: EmployerJobUpdate,
  ) {
    return this.jobs.update(request.user.id, id, input);
  }

  @Post('jobs/:id/publish')
  @HttpCode(200)
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  publish(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.jobs.transition(request.user.id, id, 'publish');
  }

  @Post('jobs/:id/pause')
  @HttpCode(200)
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  pause(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.jobs.transition(request.user.id, id, 'pause');
  }

  @Post('jobs/:id/close')
  @HttpCode(200)
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  close(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.jobs.transition(request.user.id, id, 'close');
  }

  @Post('jobs/:id/fill')
  @HttpCode(200)
  @ApiZodResponse(employerJobResponseSchema)
  @Header('Cache-Control', 'no-store')
  fill(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.jobs.transition(request.user.id, id, 'fill');
  }

  @Get('employers/me/jobs/:id/applications')
  @ApiZodResponse(employerApplicationListResponseSchema)
  @Header('Cache-Control', 'no-store')
  listApplications(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedQuery(applicationPageQuerySchema)
    query: { page: number; pageSize: number },
  ) {
    return this.applications.listForEmployer(request.user.id, id, query.page, query.pageSize);
  }

  @Patch('employers/me/applications/:id/status')
  @HttpCode(200)
  @ApiZodResponse(applicationResponseSchema)
  @Header('Cache-Control', 'no-store')
  updateApplicationStatus(
    @Req() request: EmployerRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(updateApplicationStatusSchema) input: UpdateApplicationStatus,
  ) {
    return this.applications.updateStatus(request.user.id, id, input);
  }
}
