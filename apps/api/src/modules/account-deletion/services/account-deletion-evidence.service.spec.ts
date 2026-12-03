import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrivateDocumentStorage } from '@/infrastructure/storage/private-document-storage.js';
import { AccountDeletionEvidenceService } from './account-deletion-evidence.service.js';

describe('AccountDeletionEvidenceService', () => {
  const prisma = { client: { user: { findFirst: vi.fn() } } };
  const storage = { delete: vi.fn() };
  let service: AccountDeletionEvidenceService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AccountDeletionEvidenceService,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    service = module.get(AccountDeletionEvidenceService);
  });

  it('refuses to delete evidence unless the employer is pending deletion', async () => {
    prisma.client.user.findFirst.mockResolvedValue(null);

    await expect(service.deleteForPendingEmployer('user-id')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(storage.delete).not.toHaveBeenCalled();
    expect(prisma.client.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id', primaryRole: 'EMPLOYER', status: 'DELETION_PENDING' },
      }),
    );
  });

  it('deletes authenticated evidence and checks legacy assets under both delivery types', async () => {
    prisma.client.user.findFirst.mockResolvedValue({
      employerProfile: {
        documents: [
          { storageKey: 'verified', storageAssetId: 'asset-id', mimeType: 'application/pdf' },
          { storageKey: 'legacy', storageAssetId: null, mimeType: null },
        ],
      },
    });

    await service.deleteForPendingEmployer('user-id');

    expect(storage.delete.mock.calls).toEqual([
      ['verified', 'application/pdf', 'authenticated'],
      ['legacy', 'application/pdf', 'authenticated'],
      ['legacy', 'application/pdf', 'upload'],
      ['legacy', 'image/jpeg', 'authenticated'],
      ['legacy', 'image/jpeg', 'upload'],
    ]);
  });

  it('propagates provider failures so the cleanup can be retried', async () => {
    prisma.client.user.findFirst.mockResolvedValue({
      employerProfile: {
        documents: [
          { storageKey: 'first', storageAssetId: 'asset-1', mimeType: 'image/png' },
          { storageKey: 'second', storageAssetId: 'asset-2', mimeType: 'image/png' },
        ],
      },
    });
    storage.delete
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new ServiceUnavailableException('Provider unavailable'));

    await expect(service.deleteForPendingEmployer('user-id')).rejects.toThrow(
      'Provider unavailable',
    );
    await expect(service.deleteForPendingEmployer('user-id')).resolves.toBeUndefined();
    expect(storage.delete.mock.calls).toEqual([
      ['first', 'image/png', 'authenticated'],
      ['second', 'image/png', 'authenticated'],
      ['first', 'image/png', 'authenticated'],
      ['second', 'image/png', 'authenticated'],
    ]);
  });

  it('does not silently skip an unknown document resource type', async () => {
    prisma.client.user.findFirst.mockResolvedValue({
      employerProfile: {
        documents: [{ storageKey: 'legacy', storageAssetId: null, mimeType: 'unknown/type' }],
      },
    });

    await expect(service.deleteForPendingEmployer('user-id')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(storage.delete).not.toHaveBeenCalled();
  });
});
