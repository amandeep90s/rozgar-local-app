import { ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '@/infrastructure/database/prisma.service.js';
import { PrivateDocumentStorage } from '@/infrastructure/storage/private-document-storage.js';

@Injectable()
export class AccountDeletionEvidenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: PrivateDocumentStorage,
  ) {}

  async deleteForPendingEmployer(userId: string): Promise<void> {
    const user = await this.prisma.client.user.findFirst({
      where: { id: userId, primaryRole: 'EMPLOYER', status: 'DELETION_PENDING' },
      select: {
        employerProfile: {
          select: {
            documents: {
              select: { storageKey: true, storageAssetId: true, mimeType: true },
            },
          },
        },
      },
    });
    if (!user) throw new ConflictException('Account is not pending employer deletion.');

    for (const document of user.employerProfile?.documents ?? []) {
      const mimeTypes = this.deletionMimeTypes(document.mimeType);
      const deliveryTypes: ('authenticated' | 'upload')[] = document.storageAssetId
        ? ['authenticated']
        : ['authenticated', 'upload'];
      for (const mimeType of mimeTypes) {
        for (const deliveryType of deliveryTypes) {
          await this.storage.delete(document.storageKey, mimeType, deliveryType);
        }
      }
    }
  }

  private deletionMimeTypes(mimeType: string | null): string[] {
    if (mimeType === null) return ['application/pdf', 'image/jpeg'];
    if (mimeType === 'application/pdf') return [mimeType];
    if (['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) return [mimeType];
    throw new ServiceUnavailableException('The document resource type cannot be determined.');
  }
}
