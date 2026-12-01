import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AdminRequest } from '@/modules/admin/admin-context.js';
import type { PrismaUserSuspensionRepository } from '@/modules/admin/repositories/prisma-user-suspension.repository.js';
import { UserSuspensionAdminController } from './user-suspension-admin.controller.js';

describe('UserSuspensionAdminController', () => {
  const users = { list: vi.fn(), changeStatus: vi.fn() };
  const config = { get: vi.fn() };
  const request = {
    user: { id: 'admin-id' },
    ip: '127.0.0.1',
    get: vi.fn().mockReturnValue('browser'),
  } as unknown as AdminRequest;
  const controller = new UserSuspensionAdminController(
    users as unknown as PrismaUserSuspensionRepository,
    config as unknown as ConfigService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    request.get = vi.fn().mockReturnValue('browser');
  });

  it('blocks new suspensions when the feature is disabled', () => {
    config.get.mockReturnValue('false');
    expect(() =>
      controller.changeStatus('user-id', { decision: 'SUSPEND', reason: 'Safety' }, request),
    ).toThrow(ServiceUnavailableException);
    expect(users.changeStatus).not.toHaveBeenCalled();
  });

  it('permits reactivation even if new suspensions are disabled', async () => {
    config.get.mockReturnValue('false');
    users.changeStatus.mockResolvedValue({ id: 'user-id', status: 'ACTIVE' });
    await expect(
      controller.changeStatus('user-id', { decision: 'REACTIVATE', reason: 'Resolved' }, request),
    ).resolves.toEqual({ id: 'user-id', status: 'ACTIVE' });
    expect(users.changeStatus).toHaveBeenCalledWith(
      'user-id',
      { decision: 'REACTIVATE', reason: 'Resolved' },
      { actorId: 'admin-id', ipAddress: '127.0.0.1', userAgent: 'browser' },
    );
  });

  it('reports whether new suspensions are enabled', async () => {
    config.get.mockReturnValue('true');
    users.list.mockResolvedValue({
      items: [],
      pageInfo: { page: 1, pageSize: 25, total: 0, hasNextPage: false },
    });
    await expect(controller.list({ page: 1, pageSize: 25 })).resolves.toMatchObject({
      suspensionEnabled: true,
    });
  });
});
