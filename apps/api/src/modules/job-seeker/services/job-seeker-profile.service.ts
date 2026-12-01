import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  JobSeekerPhotoUpload,
  JobSeekerProfileUpdate,
  JobSeekerSkillsQuery,
} from '@repo/contracts';
import { SeekerProfilePhotoStorage } from '@/infrastructure/storage/seeker-profile-photo-storage.js';
import { mapJobSeekerRepositoryErrors } from '@/modules/job-seeker/job-seeker-errors.js';
import { JobSeekerProfileRepository } from '@/modules/job-seeker/repositories/job-seeker-profile.repository.js';

@Injectable()
export class JobSeekerProfileService {
  constructor(
    private readonly profiles: JobSeekerProfileRepository,
    private readonly photoStorage: SeekerProfilePhotoStorage,
  ) {}

  listSkills(query: JobSeekerSkillsQuery) {
    return this.profiles.listSkills(query);
  }

  async findByUserId(userId: string) {
    const profile = await this.profiles.findByUserId(userId);
    if (!profile) throw new NotFoundException('Job seeker profile not found');
    return profile;
  }

  save(userId: string, input: JobSeekerProfileUpdate) {
    return mapJobSeekerRepositoryErrors(() => this.profiles.save(userId, input));
  }

  complete(userId: string) {
    return mapJobSeekerRepositoryErrors(() => this.profiles.complete(userId));
  }

  async uploadPhoto(userId: string, input: JobSeekerPhotoUpload) {
    const uploaded = await this.photoStorage.upload({ userId, ...input });
    let result: Awaited<ReturnType<JobSeekerProfileRepository['replacePhoto']>>;
    try {
      result = await mapJobSeekerRepositoryErrors(() =>
        this.profiles.replacePhoto(userId, { url: uploaded.url, publicId: uploaded.publicId }),
      );
    } catch (error) {
      try {
        await this.photoStorage.delete(uploaded.publicId);
      } catch (cleanupError) {
        console.error(
          'Unable to clean up an unreferenced seeker photo',
          uploaded.publicId,
          cleanupError,
        );
      }
      throw error;
    }
    if (result.previousPublicId && result.previousPublicId !== uploaded.publicId) {
      try {
        await this.photoStorage.delete(result.previousPublicId);
      } catch (error) {
        console.error(
          'Unable to invalidate a replaced seeker photo',
          result.previousPublicId,
          error,
        );
      }
    }
    return result.profile;
  }

  async removePhoto(userId: string) {
    const current = await this.profiles.findPhoto(userId);
    if (!current) return this.findByUserId(userId);
    await this.photoStorage.delete(current.publicId);
    return mapJobSeekerRepositoryErrors(() => this.profiles.removePhoto(userId, current.publicId));
  }
}
