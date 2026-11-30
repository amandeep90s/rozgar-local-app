import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  StandardSchemaValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  publicJobsQuerySchema,
  publicSkillsQuerySchema,
  publicJobListResponseSchema,
  publicJobSchema,
  publicJobCategoriesResponseSchema,
  jobSeekerSkillsResponseSchema,
  type PublicJobsQuery,
  type PublicSkillsQuery,
} from '@repo/contracts';
import { PublicJobsService } from '@/modules/employers/services/public-jobs.service.js';
import { ApiValidatedQuery, ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('public')
@ApiTags('Public jobs')
@UsePipes(new StandardSchemaValidationPipe())
export class PublicJobsController {
  constructor(private readonly jobs: PublicJobsService) {}

  @Get('jobs')
  @ApiZodResponse(publicJobListResponseSchema)
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  list(@ApiValidatedQuery(publicJobsQuerySchema) query: PublicJobsQuery) {
    return this.jobs.list(query);
  }

  @Get('jobs/:id')
  @ApiZodResponse(publicJobSchema)
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  findById(@Param('id', new ParseUUIDPipe({ version: 'all' })) id: string) {
    return this.jobs.findById(id);
  }

  @Get('job-categories')
  @ApiZodResponse(publicJobCategoriesResponseSchema)
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=900')
  categories() {
    return this.jobs.categories();
  }

  @Get('skills')
  @ApiZodResponse(jobSeekerSkillsResponseSchema)
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=900')
  skills(@ApiValidatedQuery(publicSkillsQuerySchema) query: PublicSkillsQuery) {
    return this.jobs.skills(query);
  }
}
