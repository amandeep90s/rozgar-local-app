import {
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Put,
  Delete,
  Param,
  ParseUUIDPipe,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  employerProfileUpdateSchema,
  employerVerificationDocumentUploadSchema,
  employerProfileResponseSchema,
  employerVerificationResponseSchema,
  employerVerificationDocumentResponseSchema,
  employerVerificationDocumentListResponseSchema,
  type EmployerProfileUpdate,
  type EmployerVerificationDocumentUpload,
} from '@repo/contracts';
import type { EmployerRequest } from '@/modules/employers/employer-context.js';
import { EmployerAuthGuard } from '@/modules/employers/guards/employer-auth.guard.js';
import { EmployerProfileService } from '@/modules/employers/services/employer-profile.service.js';
import { PrivateDocumentStorage } from '@/infrastructure/storage/private-document-storage.js';
import {
  ApiNoContentResponse,
  ApiValidatedBody,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('employers/me')
@ApiTags('Employer profile')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(EmployerAuthGuard)
export class EmployerProfileController {
  constructor(
    private readonly profiles: EmployerProfileService,
    private readonly documentStorage: PrivateDocumentStorage,
  ) {}

  @Get()
  @ApiZodResponse(employerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  get(@Req() request: EmployerRequest) {
    return this.profiles.findByUserId(request.user.id);
  }

  @Put()
  @ApiZodResponse(employerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  save(
    @ApiValidatedBody(employerProfileUpdateSchema) input: EmployerProfileUpdate,
    @Req() request: EmployerRequest,
  ) {
    return this.profiles.save(request.user.id, input);
  }

  @Post('complete')
  @HttpCode(200)
  @ApiZodResponse(employerProfileResponseSchema)
  @Header('Cache-Control', 'no-store')
  complete(@Req() request: EmployerRequest) {
    return this.profiles.complete(request.user.id);
  }

  @Get('verification')
  @ApiZodResponse(employerVerificationResponseSchema)
  @Header('Cache-Control', 'no-store')
  verification(@Req() request: EmployerRequest) {
    return this.profiles.verification(request.user.id);
  }

  @Get('verification/documents')
  @ApiZodResponse(employerVerificationDocumentListResponseSchema)
  @Header('Cache-Control', 'no-store')
  async documents(@Req() request: EmployerRequest) {
    const documents = await this.profiles.listDocuments(request.user.id);
    return { documents, uploadsEnabled: this.documentStorage.uploadsEnabled() };
  }

  @Post('verification/documents')
  @HttpCode(200)
  @ApiZodResponse(employerVerificationDocumentResponseSchema)
  @Header('Cache-Control', 'no-store')
  uploadDocument(
    @ApiValidatedBody(employerVerificationDocumentUploadSchema)
    input: EmployerVerificationDocumentUpload,
    @Req() request: EmployerRequest,
  ) {
    return this.profiles.uploadDocument(request.user.id, input);
  }

  @Delete('verification/documents/:documentId')
  @HttpCode(204)
  @ApiNoContentResponse('Verification document deleted')
  @Header('Cache-Control', 'no-store')
  deleteDocument(
    @Param('documentId', new ParseUUIDPipe({ version: 'all' })) documentId: string,
    @Req() request: EmployerRequest,
  ) {
    return this.profiles.deleteDocument(request.user.id, documentId);
  }

  @Post('verification/submit')
  @HttpCode(200)
  @ApiZodResponse(employerVerificationResponseSchema)
  @Header('Cache-Control', 'no-store')
  submitVerification(@Req() request: EmployerRequest) {
    return this.profiles.submitVerification(request.user.id);
  }
}
