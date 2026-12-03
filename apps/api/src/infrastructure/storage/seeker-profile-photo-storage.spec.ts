import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { MAX_JOB_SEEKER_PHOTO_BYTES } from '@repo/contracts';
import { SeekerProfilePhotoStorage } from './seeker-profile-photo-storage.js';

describe('SeekerProfilePhotoStorage', () => {
  const settings: Record<string, string> = {
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: 'test-key',
    CLOUDINARY_API_SECRET: 'test-secret',
  };
  let storage: SeekerProfilePhotoStorage;
  const userId = '01900000-0000-7000-8000-000000000001';
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SeekerProfilePhotoStorage,
        { provide: ConfigService, useValue: { get: (name: string) => settings[name] } },
      ],
    }).compile();
    storage = module.get(SeekerProfilePhotoStorage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uploads the image as a multipart file and verifies the returned asset', async () => {
    const fetchMock = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      expect(init.body).toBeInstanceOf(FormData);
      const form = init.body as FormData;
      const file = form.get('file');
      expect(file).toBeInstanceOf(Blob);
      if (!(file instanceof Blob)) throw new Error('Expected file');
      expect(file.type).toBe('image/png');
      expect(Buffer.from(await file.arrayBuffer())).toEqual(png);
      const publicId = form.get('public_id');
      return Response.json({
        public_id: publicId,
        asset_id: 'asset-id',
        resource_type: 'image',
        type: 'upload',
        format: 'png',
        secure_url: `https://res.cloudinary.com/test-cloud/image/upload/${publicId}.png`,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      storage.upload({ userId, file: { mimetype: 'image/png', buffer: png } }),
    ).resolves.toMatchObject({ url: expect.stringContaining('res.cloudinary.com') });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('rejects invalid, mismatched and oversized files without sending them to Cloudinary', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    for (const file of [
      { mimetype: 'image/png', buffer: Buffer.alloc(0) },
      { mimetype: 'image/jpeg', buffer: png },
      { mimetype: 'image/svg+xml', buffer: png },
      { mimetype: 'image/png', buffer: Buffer.alloc(MAX_JOB_SEEKER_PHOTO_BYTES + 1) },
    ]) {
      await expect(storage.upload({ userId, file })).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
