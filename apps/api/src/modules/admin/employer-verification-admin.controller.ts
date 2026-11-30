import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  HttpCode,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminEmployerDocumentReviewSchema,
  adminEmployerVerificationDecisionSchema,
  adminEmployerVerificationQuerySchema,
  adminEmployerDocumentAccessResponseSchema,
  adminEmployerVerificationListResponseSchema,
  adminEmployerVerificationDetailResponseSchema,
  adminEmployerVerificationDecisionResponseSchema,
  adminEmployerDocumentReviewResponseSchema,
  type AdminEmployerDocumentReview,
  type AdminEmployerVerificationDecision,
  type AdminEmployerVerificationQuery,
} from '@repo/contracts';
import { getAdminActionContext, type AdminRequest } from '@/modules/admin/admin-context.js';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { EmployerVerificationAdminService } from '@/modules/admin/services/employer-verification-admin.service.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('admin/employer-verifications')
@ApiTags('Admin employer verification')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(AdminAuthGuard)
export class EmployerVerificationAdminController {
  constructor(private readonly verifications: EmployerVerificationAdminService) {}

  @Get()
  @ApiZodResponse(adminEmployerVerificationListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(
    @ApiValidatedQuery(adminEmployerVerificationQuerySchema) query: AdminEmployerVerificationQuery,
  ) {
    return this.verifications.list(query);
  }

  @Get(':id')
  @ApiZodResponse(adminEmployerVerificationDetailResponseSchema)
  @Header('Cache-Control', 'no-store')
  findById(@Param('id', new ParseUUIDPipe({ version: 'all' })) id: string) {
    return this.verifications.findById(id);
  }

  @Patch(':id')
  @ApiZodResponse(adminEmployerVerificationDecisionResponseSchema)
  @Header('Cache-Control', 'no-store')
  review(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(adminEmployerVerificationDecisionSchema)
    body: AdminEmployerVerificationDecision,
    @Req() request: AdminRequest,
  ) {
    return this.verifications.review(id, body, getAdminActionContext(request));
  }

  @Patch(':id/documents/:documentId')
  @ApiZodResponse(adminEmployerDocumentReviewResponseSchema)
  @Header('Cache-Control', 'no-store')
  reviewDocument(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @Param('documentId', new ParseUUIDPipe({ version: 'all' })) documentId: string,
    @ApiValidatedBody(adminEmployerDocumentReviewSchema) body: AdminEmployerDocumentReview,
    @Req() request: AdminRequest,
  ) {
    return this.verifications.reviewDocument(id, documentId, body, getAdminActionContext(request));
  }

  @Post(':id/documents/:documentId/access')
  @HttpCode(200)
  @ApiZodResponse(adminEmployerDocumentAccessResponseSchema)
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  documentAccess(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @Param('documentId', new ParseUUIDPipe({ version: 'all' })) documentId: string,
    @Req() request: AdminRequest,
  ) {
    return this.verifications.documentAccess(id, documentId, getAdminActionContext(request));
  }
}
