import { Injectable, NotFoundException } from '@nestjs/common';
import type { EmployerProfileUpdate, EmployerVerificationDocumentUpload } from '@repo/contracts';
import { mapEmployerRepositoryErrors } from '@/modules/employers/employer-errors.js';
import { PrismaEmployerProfileRepository } from '@/modules/employers/repositories/prisma-employer-profile.repository.js';

@Injectable()
export class EmployerProfileService {
  constructor(private readonly profiles: PrismaEmployerProfileRepository) {}

  async findByUserId(userId: string) {
    const profile = await this.profiles.findByUserId(userId);
    if (!profile) throw new NotFoundException('Employer profile not found');
    return profile;
  }

  async verification(userId: string) {
    const profile = await this.findByUserId(userId);
    return profile.verification;
  }

  save(userId: string, input: EmployerProfileUpdate) {
    return mapEmployerRepositoryErrors(() => this.profiles.save(userId, input));
  }

  complete(userId: string) {
    return mapEmployerRepositoryErrors(() => this.profiles.complete(userId));
  }

  listDocuments(userId: string) {
    return mapEmployerRepositoryErrors(() => this.profiles.listDocuments(userId));
  }

  uploadDocument(userId: string, input: EmployerVerificationDocumentUpload) {
    return mapEmployerRepositoryErrors(() => this.profiles.uploadDocument(userId, input));
  }

  submitVerification(userId: string) {
    return mapEmployerRepositoryErrors(() => this.profiles.submit(userId));
  }

  deleteDocument(userId: string, documentId: string) {
    return mapEmployerRepositoryErrors(() => this.profiles.deleteDocument(userId, documentId));
  }
}
