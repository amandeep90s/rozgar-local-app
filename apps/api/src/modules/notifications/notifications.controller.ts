import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  notificationsQuerySchema,
  notificationsListResponseSchema,
  notificationReadResponseSchema,
  notificationsReadAllResponseSchema,
  type NotificationsQuery,
} from '@repo/contracts';
import type { NotificationRequest } from '@/modules/notifications/notification-context.js';
import { NotificationAuthGuard } from '@/modules/notifications/notification-auth.guard.js';
import { NotificationsService } from '@/modules/notifications/services/notifications.service.js';
import { ApiValidatedQuery, ApiZodResponse } from '@/openapi/schema-decorators.js';

@Controller('notifications')
@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@UsePipes(new StandardSchemaValidationPipe())
@UseGuards(NotificationAuthGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiZodResponse(notificationsListResponseSchema)
  @Header('Cache-Control', 'no-store')
  list(
    @Req() request: NotificationRequest,
    @ApiValidatedQuery(notificationsQuerySchema) query: NotificationsQuery,
  ) {
    return this.notifications.list(request.user.id, query);
  }

  @Post(':id/read')
  @ApiZodResponse(notificationReadResponseSchema, 201)
  @Header('Cache-Control', 'no-store')
  markRead(
    @Req() request: NotificationRequest,
    @Param('id', new ParseUUIDPipe({ version: 'all' })) id: string,
  ) {
    return this.notifications.markRead(request.user.id, id);
  }

  @Post('read-all')
  @ApiZodResponse(notificationsReadAllResponseSchema, 201)
  @Header('Cache-Control', 'no-store')
  markAllRead(@Req() request: NotificationRequest) {
    return this.notifications.markAllRead(request.user.id);
  }
}
