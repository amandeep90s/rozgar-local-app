import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  ServiceUnavailableException,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  adminUserListResponseSchema,
  adminUserQuerySchema,
  adminUserSuspensionDecisionSchema,
  adminUserSuspensionResponseSchema,
  type AdminUserQuery,
  type AdminUserSuspensionDecision,
} from '@repo/contracts';
import { getAdminActionContext, type AdminRequest } from '@/modules/admin/admin-context.js';
import { mapAdminRepositoryErrors } from '@/modules/admin/admin-errors.js';
import { AdminAuthGuard } from '@/modules/admin/guards/admin-auth.guard.js';
import { PrismaUserSuspensionRepository } from '@/modules/admin/repositories/prisma-user-suspension.repository.js';
import {
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from '@/openapi/schema-decorators.js';

@Controller('admin/users')
@ApiTags('Admin users')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(AdminAuthGuard)
export class UserSuspensionAdminController {
  constructor(
    private readonly users: PrismaUserSuspensionRepository,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @ApiZodResponse(adminUserListResponseSchema)
  @Header('Cache-Control', 'no-store')
  async list(@ApiValidatedQuery(adminUserQuerySchema) query: AdminUserQuery) {
    const result = await this.users.list(query);
    return {
      ...result,
      suspensionEnabled: this.config.get<string>('ADMIN_USER_SUSPENSION_ENABLED') === 'true',
    };
  }

  @Patch(':id/suspension')
  @ApiZodResponse(adminUserSuspensionResponseSchema)
  @Header('Cache-Control', 'no-store')
  changeStatus(
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
    @ApiValidatedBody(adminUserSuspensionDecisionSchema) body: AdminUserSuspensionDecision,
    @Req() request: AdminRequest,
  ) {
    if (
      body.decision === 'SUSPEND' &&
      this.config.get<string>('ADMIN_USER_SUSPENSION_ENABLED') !== 'true'
    ) {
      throw new ServiceUnavailableException('User suspension is not enabled.');
    }
    return mapAdminRepositoryErrors(() =>
      this.users.changeStatus(id, body, getAdminActionContext(request)),
    );
  }
}
