import type { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MAX_JOB_SEEKER_PHOTO_BYTES } from '@repo/contracts';
import request from 'supertest';
import { ApplicationService } from '@/modules/applications/application.service.js';
import { JobSeekerAuthGuard } from '@/modules/job-seeker/guards/job-seeker-auth.guard.js';
import { JobSeekerProfileController } from '@/modules/job-seeker/job-seeker-profile.controller.js';
import { JobSeekerProfileService } from '@/modules/job-seeker/services/job-seeker-profile.service.js';
import { SavedJobsService } from '@/modules/job-seeker/services/saved-jobs.service.js';

describe('seeker photo multipart endpoint', () => {
  let app: INestApplication;
  const profiles = { uploadPhoto: vi.fn() };
  const userId = '01900000-0000-7000-8000-000000000001';

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [JobSeekerProfileController],
      providers: [
        { provide: JobSeekerProfileService, useValue: profiles },
        { provide: ApplicationService, useValue: {} },
        { provide: SavedJobsService, useValue: {} },
      ],
    })
      .overrideGuard(JobSeekerAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest<{ user: { id: string } }>().user = { id: userId };
          return true;
        },
      })
      .compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    profiles.uploadPhoto.mockReset().mockResolvedValue({ id: 'profile-id' });
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts a multipart photo at the 5 MiB limit', async () => {
    const photo = Buffer.alloc(MAX_JOB_SEEKER_PHOTO_BYTES);
    await request(app.getHttpServer())
      .post('/job-seeker/profile/photo')
      .attach('photo', photo, { filename: 'photo.png', contentType: 'image/png' })
      .expect(200);
    expect(profiles.uploadPhoto).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ mimetype: 'image/png', buffer: photo }),
    );
  });

  it('rejects missing and oversized files before invoking the service', async () => {
    await request(app.getHttpServer()).post('/job-seeker/profile/photo').expect(400);
    await request(app.getHttpServer())
      .post('/job-seeker/profile/photo')
      .attach('photo', Buffer.alloc(MAX_JOB_SEEKER_PHOTO_BYTES + 1), {
        filename: 'photo.png',
        contentType: 'image/png',
      })
      .expect(413);
    expect(profiles.uploadPhoto).not.toHaveBeenCalled();
  });
});
