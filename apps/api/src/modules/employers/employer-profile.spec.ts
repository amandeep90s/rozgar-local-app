import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  employerProfileUpdateSchema,
  employerVerificationDocumentListResponseSchema,
  employerVerificationDocumentUploadSchema,
  registrationRequestSchema,
} from '@repo/contracts';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { AuthService } from '@/modules/auth/services/auth.service.js';
import {
  EmployerIdentityChangeConflictError,
  EmployerProfileIncompleteError,
} from '@/modules/employers/employer-errors.js';
import { EmployerAuthGuard } from '@/modules/employers/guards/employer-auth.guard.js';
import { PrismaEmployerProfileRepository } from '@/modules/employers/repositories/prisma-employer-profile.repository.js';
import { EmployerProfileService } from '@/modules/employers/services/employer-profile.service.js';
import { PrivateDocumentStorage } from '@/infrastructure/storage/private-document-storage.js';
import { EmployerProfileController } from '@/modules/employers/employer-profile.controller.js';
import type { EmployerRequest } from '@/modules/employers/employer-context.js';

describe('employer request validation', () => {
  it('accepts employer registration but rejects public admin registration', () => {
    const registration = { name: 'Sam', email: 'sam@example.com', password: 'password123' };
    expect(registrationRequestSchema.safeParse({ ...registration, role: 'EMPLOYER' }).success).toBe(
      true,
    );
    expect(registrationRequestSchema.safeParse({ ...registration, role: 'ADMIN' }).success).toBe(
      false,
    );
  });

  it('accepts partial drafts but rejects server-managed fields and unsafe websites', () => {
    expect(employerProfileUpdateSchema.safeParse({ cityName: 'Ludhiana' }).success).toBe(true);
    expect(employerProfileUpdateSchema.safeParse({ verificationStatus: 'VERIFIED' }).success).toBe(
      false,
    );
    expect(employerProfileUpdateSchema.safeParse({ userId: 'other-user' }).success).toBe(false);
    expect(
      employerProfileUpdateSchema.safeParse({ websiteUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(employerProfileUpdateSchema.safeParse({ websiteUrl: 'not a url' }).success).toBe(false);
  });

  it('requires a supported private evidence document type and file type', () => {
    expect(
      employerVerificationDocumentUploadSchema.safeParse({
        documentType: 'GST_CERTIFICATE',
        evidencePolicyConfirmed: true,
        originalName: 'gst.pdf',
        mimeType: 'application/pdf',
        base64Data: 'AAAA',
      }).success,
    ).toBe(true);
    expect(
      employerVerificationDocumentUploadSchema.safeParse({
        documentType: 'GST_CERTIFICATE',
        originalName: 'gst.pdf',
        mimeType: 'application/pdf',
        base64Data: 'AAAA',
      }).success,
    ).toBe(false);
    expect(
      employerVerificationDocumentUploadSchema.safeParse({
        documentType: 'GST_CERTIFICATE',
        evidencePolicyConfirmed: true,
        originalName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        base64Data: 'AAAA',
      }).success,
    ).toBe(false);
  });
});

describe('EmployerProfileController document availability', () => {
  const profiles = { listDocuments: vi.fn() };
  const storage = { uploadsEnabled: vi.fn() };
  const request = { user: { id: 'user-id' } } as EmployerRequest;
  let controller: EmployerProfileController;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [EmployerProfileController],
      providers: [
        { provide: EmployerProfileService, useValue: profiles },
        { provide: PrivateDocumentStorage, useValue: storage },
        { provide: AuthService, useValue: {} },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();
    controller = module.get(EmployerProfileController);
  });

  it.each([false, true])('reports upload availability as %s', async (enabled) => {
    profiles.listDocuments.mockResolvedValue([]);
    storage.uploadsEnabled.mockReturnValue(enabled);

    const response = await controller.documents(request);

    expect(employerVerificationDocumentListResponseSchema.parse(response)).toEqual({
      documents: [],
      uploadsEnabled: enabled,
    });
    expect(profiles.listDocuments).toHaveBeenCalledWith('user-id');
  });
});

describe('EmployerAuthGuard', () => {
  const auth = { currentUser: vi.fn() };
  const prisma = { client: { user: { findUnique: vi.fn() } } };
  let guard: EmployerAuthGuard;

  const context = (authorization?: string) =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        EmployerAuthGuard,
        { provide: AuthService, useValue: auth },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    guard = module.get(EmployerAuthGuard);
  });

  it('rejects missing credentials and non-employer roles', async () => {
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(UnauthorizedException);
    auth.currentUser.mockResolvedValue({ id: 'user-id' });
    prisma.client.user.findUnique.mockResolvedValue({ primaryRole: 'JOB_SEEKER' });
    await expect(guard.canActivate(context('Bearer token'))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('accepts an authenticated employer', async () => {
    auth.currentUser.mockResolvedValue({ id: 'user-id' });
    prisma.client.user.findUnique.mockResolvedValue({ primaryRole: 'EMPLOYER' });
    await expect(guard.canActivate(context('Bearer token'))).resolves.toBe(true);
  });
});

describe('PrismaEmployerProfileRepository', () => {
  const tx = {
    $queryRaw: vi.fn(),
    employerProfile: {
      findUnique: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
    employerDocument: {
      count: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      deleteMany: vi.fn(),
    },
    auditLog: { create: vi.fn() },
  };
  const prisma = {
    client: {
      $transaction: vi.fn(),
      employerProfile: { findUnique: vi.fn() },
      employerDocument: { count: vi.fn() },
    },
  };
  let repository: PrismaEmployerProfileRepository;

  const profile = {
    id: 'profile-id',
    businessName: 'Example Shop',
    employerType: 'SHOP',
    contactPersonName: 'Sam',
    businessPhone: '1234567890',
    stateName: 'Punjab',
    cityName: 'Ludhiana',
    businessDescription: null,
    addressLine: null,
    websiteUrl: null,
    showEmail: false,
    showPhone: false,
    completedAt: null,
    verificationStatus: 'NOT_SUBMITTED',
    verificationLevel: 'NONE',
    verificationSubmittedAt: null,
    verifiedAt: null,
    rejectionReason: null,
    verificationNote: null,
    user: { email: 'sam@example.com' },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.client.$transaction.mockImplementation((operation) => operation(tx));
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        {
          provide: PrivateDocumentStorage,
          useValue: { upload: vi.fn(), delete: vi.fn() },
        },
      ],
    }).compile();
    repository = module.get(PrismaEmployerProfileRepository);
  });

  it('saves an incomplete draft with private contact settings', async () => {
    tx.employerProfile.findUnique.mockResolvedValue(null);
    tx.employerProfile.upsert.mockResolvedValue({
      ...profile,
      businessName: null,
      employerType: null,
    });
    await expect(repository.save('user-id', { cityName: 'Ludhiana' })).resolves.toMatchObject({
      businessName: null,
      showEmail: false,
      showPhone: false,
      completedAt: null,
    });
  });

  it('requires all minimum fields before completing a profile', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({ ...profile, employerType: null });
    await expect(repository.complete('user-id')).rejects.toBeInstanceOf(
      EmployerProfileIncompleteError,
    );
    expect(tx.employerProfile.update).not.toHaveBeenCalled();
  });

  it('completes a valid profile without changing verification status', async () => {
    const completedAt = new Date('2026-11-26T00:00:00.000Z');
    tx.employerProfile.findUnique.mockResolvedValue(profile);
    tx.employerProfile.update.mockResolvedValue({ ...profile, completedAt });
    await expect(repository.complete('user-id')).resolves.toMatchObject({
      completedAt: completedAt.toISOString(),
      verification: { verificationStatus: 'NOT_SUBMITTED' },
    });
  });

  it('queues verified identity changes for re-review and audits the changed fields', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      ...profile,
      verificationStatus: 'VERIFIED',
    });
    tx.employerProfile.upsert.mockResolvedValue({
      ...profile,
      businessName: 'Another Shop',
      verificationStatus: 'PENDING',
      verificationLevel: 'NONE',
      verificationSubmittedAt: new Date('2026-11-26T00:00:00.000Z'),
      verifiedAt: null,
    });

    await expect(
      repository.save('user-id', { businessName: 'Another Shop' }),
    ).resolves.toMatchObject({
      businessName: 'Another Shop',
      verification: { verificationStatus: 'PENDING', verificationLevel: 'NONE' },
    });
    expect(tx.employerProfile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          businessName: 'Another Shop',
          verificationStatus: 'PENDING',
          verifiedAt: null,
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'user-id',
        entityType: 'EMPLOYER_VERIFICATION',
        entityId: 'profile-id',
        action: 'EMPLOYER_IDENTITY_CHANGE_REVIEW_REQUESTED',
        metadata: { changedFields: ['businessName'] },
      },
    });
  });

  it('blocks sensitive identity edits while a review is pending', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      ...profile,
      verificationStatus: 'PENDING',
    });
    await expect(
      repository.save('user-id', { businessName: 'Another Shop' }),
    ).rejects.toBeInstanceOf(EmployerIdentityChangeConflictError);
    expect(tx.employerProfile.upsert).not.toHaveBeenCalled();
  });

  it('allows non-sensitive edits after verification submission', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      ...profile,
      verificationStatus: 'VERIFIED',
    });
    tx.employerProfile.upsert.mockResolvedValue({
      ...profile,
      verificationStatus: 'VERIFIED',
      showEmail: true,
    });
    await expect(repository.save('user-id', { showEmail: true })).resolves.toMatchObject({
      showEmail: true,
      verification: { verificationStatus: 'VERIFIED' },
    });
  });

  it('queues evidence uploaded by a verified employer for re-review', async () => {
    const uploadedDocument = {
      id: 'document-id',
      documentType: 'GST_CERTIFICATE',
      originalName: 'gst.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: BigInt(4),
      reviewStatus: 'PENDING',
      reviewNote: null,
      createdAt: new Date('2026-11-26T00:00:00.000Z'),
    };
    prisma.client.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      completedAt: new Date('2026-11-26T00:00:00.000Z'),
      verificationStatus: 'VERIFIED',
    });
    prisma.client.employerDocument.count.mockResolvedValue(0);
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      completedAt: new Date('2026-11-26T00:00:00.000Z'),
      verificationStatus: 'VERIFIED',
    });
    tx.employerDocument.count.mockResolvedValue(0);
    tx.employerDocument.create.mockResolvedValue(uploadedDocument);
    const storage = {
      upload: vi.fn().mockResolvedValue({
        publicId: 'private/document-key',
        assetId: 'asset-id',
        bytes: 4,
      }),
      delete: vi.fn(),
    };
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    const repository = module.get(PrismaEmployerProfileRepository);

    await expect(
      repository.uploadDocument('user-id', {
        documentType: 'GST_CERTIFICATE',
        evidencePolicyConfirmed: true,
        originalName: 'gst.pdf',
        mimeType: 'application/pdf',
        base64Data: 'AAAA',
      }),
    ).resolves.toMatchObject({ id: 'document-id', reviewStatus: 'PENDING' });

    expect(tx.employerProfile.update).toHaveBeenCalledWith({
      where: { userId: 'user-id' },
      data: expect.objectContaining({
        verificationStatus: 'PENDING',
        verificationLevel: 'NONE',
        verifiedAt: null,
      }),
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'user-id',
        entityType: 'EMPLOYER_DOCUMENT',
        entityId: 'document-id',
        action: 'EMPLOYER_VERIFICATION_REVIEW_REQUESTED_AFTER_EVIDENCE_CHANGE',
        metadata: { employerId: 'profile-id', previousStatus: 'VERIFIED' },
      },
    });
  });

  it('deletes an employer document from private storage before removing its record', async () => {
    const document = {
      id: 'document-id',
      storageKey: 'private/document-key',
      storageAssetId: 'asset-id',
      mimeType: 'application/pdf',
    };
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      verificationStatus: 'UNDER_REVIEW',
    });
    tx.employerDocument.findFirst.mockResolvedValue(document);
    tx.employerDocument.count.mockResolvedValue(2);
    tx.employerDocument.deleteMany.mockResolvedValue({ count: 1 });
    const storage = {
      upload: vi.fn(),
      delete: vi.fn().mockImplementation(async () => {
        expect(tx.employerDocument.deleteMany).not.toHaveBeenCalled();
      }),
    };
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    const repository = module.get(PrismaEmployerProfileRepository);

    await expect(repository.deleteDocument('user-id', 'document-id')).resolves.toBeUndefined();

    expect(storage.delete).toHaveBeenCalledWith(
      document.storageKey,
      document.mimeType,
      'authenticated',
    );
    expect(tx.employerDocument.deleteMany).toHaveBeenCalledWith({
      where: { id: document.id, employerId: 'profile-id' },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'user-id',
        entityType: 'EMPLOYER_DOCUMENT',
        entityId: 'document-id',
        action: 'EMPLOYER_DOCUMENT_DELETED_BY_OWNER',
        metadata: { employerId: 'profile-id' },
      },
    });
    expect(tx.employerProfile.update).toHaveBeenCalledWith({
      where: { userId: 'user-id' },
      data: expect.objectContaining({ verificationStatus: 'PENDING' }),
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'user-id',
        entityType: 'EMPLOYER_VERIFICATION',
        entityId: 'profile-id',
        action: 'EMPLOYER_VERIFICATION_REVIEW_REQUESTED_AFTER_EVIDENCE_CHANGE',
        metadata: { documentId: 'document-id', change: 'DELETED' },
      },
    });
  });

  it('does not remove an evidence record when private storage deletion fails', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      verificationStatus: 'PENDING',
    });
    tx.employerDocument.count.mockResolvedValue(2);
    tx.employerDocument.findFirst.mockResolvedValue({
      id: 'document-id',
      storageKey: 'private/document-key',
      mimeType: 'application/pdf',
    });
    const storage = {
      upload: vi.fn(),
      delete: vi.fn().mockRejectedValue(new Error('Storage unavailable')),
    };
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    const repository = module.get(PrismaEmployerProfileRepository);

    await expect(repository.deleteDocument('user-id', 'document-id')).rejects.toThrow(
      'Storage unavailable',
    );
    expect(tx.employerDocument.deleteMany).not.toHaveBeenCalled();
  });

  it('does not allow employers to remove evidence after verification or suspension', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      verificationStatus: 'VERIFIED',
    });
    const storage = { upload: vi.fn(), delete: vi.fn() };
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    const repository = module.get(PrismaEmployerProfileRepository);

    await expect(repository.deleteDocument('user-id', 'document-id')).rejects.toThrow(
      'Documents cannot be changed after verification is complete or suspended',
    );
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('requires replacement evidence before removing the last document during review', async () => {
    tx.employerProfile.findUnique.mockResolvedValue({
      id: 'profile-id',
      verificationStatus: 'PENDING',
    });
    tx.employerDocument.findFirst.mockResolvedValue({
      id: 'document-id',
      storageKey: 'private/document-key',
      mimeType: 'application/pdf',
    });
    tx.employerDocument.count.mockResolvedValue(1);
    const storage = { upload: vi.fn(), delete: vi.fn() };
    const module = await Test.createTestingModule({
      providers: [
        PrismaEmployerProfileRepository,
        { provide: PrismaService, useValue: prisma },
        { provide: PrivateDocumentStorage, useValue: storage },
      ],
    }).compile();
    const repository = module.get(PrismaEmployerProfileRepository);

    await expect(repository.deleteDocument('user-id', 'document-id')).rejects.toThrow(
      'Upload replacement evidence before removing the last document during review',
    );
    expect(storage.delete).not.toHaveBeenCalled();
    expect(tx.employerDocument.deleteMany).not.toHaveBeenCalled();
  });
});

describe('EmployerProfileService', () => {
  it('maps incomplete profile errors to a client error', async () => {
    const module = await Test.createTestingModule({
      providers: [
        EmployerProfileService,
        {
          provide: PrismaEmployerProfileRepository,
          useValue: { complete: vi.fn().mockRejectedValue(new EmployerProfileIncompleteError()) },
        },
      ],
    }).compile();
    const service = module.get(EmployerProfileService);
    await expect(service.complete('user-id')).rejects.toBeInstanceOf(BadRequestException);
  });
});
