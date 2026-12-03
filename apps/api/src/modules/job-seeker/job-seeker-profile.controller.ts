import {
  Controller,
  BadRequestException,
  Delete,
  Get,
  Header,
  HttpCode,
  Post,
  Param,
  ParseUUIDPipe,
  Put,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UseInterceptors,
  UsePipes,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  jobSeekerProfileUpdateSchema,
  MAX_JOB_SEEKER_PHOTO_BYTES,
  jobSeekerSkillsQuerySchema,
  applicationPageQuerySchema,
  createApplicationSchema,
  savedJobsQuerySchema,
  jobSeekerProfileResponseSchema,
  jobSeekerSkillsResponseSchema,
  seekerApplicationListResponseSchema,
  applicationResponseSchema,
  savedJobListResponseSchema,
  savedJobStateSchema,
  type CreateApplication,
  type JobSeekerProfileUpdate,
  type JobSeekerSkillsQuery,
  type SavedJobsQuery,
} from '@repo/contracts';
import type { ProfilePhotoUpload } from '@/infrastructure/storage/seeker-profile-photo-storage.js';
import type { JobSeekerRequest } from '@/modules/job-seeker/job-seeker-context.js';
import { JobSeekerAuthGuard } from '@/modules/job-seeker/guards/job-seeker-auth.guard.js';
import { JobSeekerProfileService } from '@/modules/job-seeker/services/job-seeker-profile.service.js';
import { ApplicationService } from '@/modules/applications/application.service.js';
import { SavedJobsService } from '@/modules/job-seeker/services/saved-jobs.service.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('job-seeker')
@ApiTags('Job seeker')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(JobSeekerAuthGuard)
export class JobSeekerProfileController {
  constructor(
    private readonly profiles: JobSeekerProfileService,
    private readonly applications: ApplicationService,
    private readonly savedJobs: SavedJobsService,
  ) {}

  @Get('profile')
  @ApiZodResponse(jobSeekerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  get(@Req() request: JobSeekerRequest) {
    return this.profiles.findByUserId(request.user.id);
  }

  @Put('profile')
  @ApiZodResponse(jobSeekerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  save(
    @ApiValidatedBody(jobSeekerProfileUpdateSchema) input: JobSeekerProfileUpdate,
    @Req() request: JobSeekerRequest,
  ) {
    return this.profiles.save(request.user.id, input);
  }

  @Post('profile/complete')
  @HttpCode(200)
  @ApiZodResponse(jobSeekerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  complete(@Req() request: JobSeekerRequest) {
    return this.profiles.complete(request.user.id);
  }

  @Post('profile/photo')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('photo', {
      limits: { fileSize: MAX_JOB_SEEKER_PHOTO_BYTES, files: 1, fields: 0 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['photo'],
      properties: { photo: { type: 'string', format: 'binary' } },
    },
  })
  @ApiZodResponse(jobSeekerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  uploadPhoto(
    @UploadedFile() file: ProfilePhotoUpload | undefined,
    @Req() request: JobSeekerRequest,
  ) {
    if (!file) throw new BadRequestException('Choose a profile photo to upload.');
    return this.profiles.uploadPhoto(request.user.id, file);
  }

  @Delete('profile/photo')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiZodResponse(jobSeekerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  removePhoto(@Req() request: JobSeekerRequest) {
    return this.profiles.removePhoto(request.user.id);
  }

  @Get('skills')
  @ApiZodResponse(jobSeekerSkillsResponseSchema)
  @Header('Cache-Control', 'no-store')
  listSkills(@ApiValidatedQuery(jobSeekerSkillsQuerySchema) query: JobSeekerSkillsQuery) {
    return this.profiles.listSkills(query);
  }

  @Post('jobs/:jobId/applications')
  @HttpCode(201)
  @ApiZodResponse(applicationResponseSchema, 201)
  @Header('Cache-Control', 'no-store')
  apply(
    @Param('jobId', new ParseUUIDPipe({ version: 'all' })) jobId: string,
    @ApiValidatedBody(createApplicationSchema) input: CreateApplication,
    @Req() request: JobSeekerRequest,
  ) {
    return this.applications.apply(request.user.id, jobId, input);
  }

  @Get('applications')
  @ApiZodResponse(seekerApplicationListResponseSchema)
  @Header('Cache-Control', 'no-store')
  listApplications(
    @Req() request: JobSeekerRequest,
    @ApiValidatedQuery(applicationPageQuerySchema)
    query: { page: number; pageSize: number },
  ) {
    return this.applications.listForSeeker(request.user.id, query.page, query.pageSize);
  }

  @Post('applications/:id/withdraw')
  @HttpCode(200)
  @ApiZodResponse(applicationResponseSchema)
  @Header('Cache-Control', 'no-store')
  withdrawApplication(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @Req() request: JobSeekerRequest,
  ) {
    return this.applications.withdraw(request.user.id, id);
  }

  @Get('saved-jobs')
  @ApiZodResponse(savedJobListResponseSchema)
  @Header('Cache-Control', 'no-store')
  listSavedJobs(
    @Req() request: JobSeekerRequest,
    @ApiValidatedQuery(savedJobsQuerySchema) query: SavedJobsQuery,
  ) {
    return this.savedJobs.list(request.user.id, query);
  }

  @Get('saved-jobs/:jobId')
  @ApiZodResponse(savedJobStateSchema)
  @Header('Cache-Control', 'no-store')
  savedJobState(
    @Req() request: JobSeekerRequest,
    @Param('jobId', new ParseUUIDPipe({ version: 'all' })) jobId: string,
  ) {
    return this.savedJobs.findState(request.user.id, jobId);
  }

  @Put('saved-jobs/:jobId')
  @ApiZodResponse(savedJobStateSchema)
  @Header('Cache-Control', 'no-store')
  saveJob(
    @Req() request: JobSeekerRequest,
    @Param('jobId', new ParseUUIDPipe({ version: 'all' })) jobId: string,
  ) {
    return this.savedJobs.save(request.user.id, jobId);
  }

  @Delete('saved-jobs/:jobId')
  @ApiZodResponse(savedJobStateSchema)
  @Header('Cache-Control', 'no-store')
  removeSavedJob(
    @Req() request: JobSeekerRequest,
    @Param('jobId', new ParseUUIDPipe({ version: 'all' })) jobId: string,
  ) {
    return this.savedJobs.remove(request.user.id, jobId);
  }
}
