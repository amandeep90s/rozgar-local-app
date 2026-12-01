import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const supportedTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

type ProfilePhotoMimeType = keyof typeof supportedTypes;

function isImageType(bytes: Buffer, mimeType: ProfilePhotoMimeType): boolean {
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  return (
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  );
}

@Injectable()
export class SeekerProfilePhotoStorage {
  constructor(private readonly config: ConfigService) {}

  async upload(input: {
    userId: string;
    mimeType: ProfilePhotoMimeType;
    base64Data: string;
  }): Promise<{ publicId: string; url: string }> {
    const { cloudName, apiKey, apiSecret } = this.credentials();
    const bytes = Buffer.from(input.base64Data, 'base64');
    if (
      bytes.length === 0 ||
      bytes.length > MAX_PHOTO_BYTES ||
      !isImageType(bytes, input.mimeType)
    ) {
      throw new BadRequestException(
        'Choose a valid JPEG, PNG, or WebP image no larger than 5 MiB.',
      );
    }

    const publicId = `rozgarlocal/seeker-profile-photos/${input.userId}/${randomUUID()}`;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const transformation = 'c_fill,g_face,h_512,w_512,fl_force_strip';
    const signedParams = { public_id: publicId, timestamp, transformation };
    const signature = createHash('sha256')
      .update(
        Object.entries(signedParams)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, value]) => `${key}=${value}`)
          .join('&') + apiSecret,
      )
      .digest('hex');

    const form = new FormData();
    form.set('api_key', apiKey);
    form.set('timestamp', timestamp);
    form.set('public_id', publicId);
    form.set('transformation', transformation);
    form.set('signature', signature);
    form.set('file', `data:${input.mimeType};base64,${input.base64Data}`);

    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: 'POST', body: form, signal: AbortSignal.timeout(15_000) },
      );
    } catch (error) {
      console.error('Cloudinary profile photo upload outcome unknown', publicId, error);
      throw new ServiceUnavailableException('The photo upload could not be confirmed.');
    }
    if (!response.ok) {
      console.error('Cloudinary profile photo upload failed', response.status);
      throw new ServiceUnavailableException('The photo could not be stored. Please try again.');
    }

    let result: {
      public_id?: string;
      asset_id?: string;
      resource_type?: string;
      secure_url?: string;
      format?: string;
      type?: string;
    } | null;
    try {
      result = (await response.json()) as typeof result;
    } catch (error) {
      console.error('Cloudinary profile photo response was invalid', publicId, error);
      throw new ServiceUnavailableException('The photo upload could not be confirmed.');
    }

    const format = supportedTypes[input.mimeType];
    let secureUrl: URL | undefined;
    try {
      secureUrl = result?.secure_url ? new URL(result.secure_url) : undefined;
    } catch {
      secureUrl = undefined;
    }
    if (
      !result ||
      result.public_id !== publicId ||
      typeof result.asset_id !== 'string' ||
      !/^[a-zA-Z0-9_-]+$/.test(result.asset_id) ||
      result.resource_type !== 'image' ||
      result.type !== 'upload' ||
      result.format !== format ||
      secureUrl?.protocol !== 'https:' ||
      secureUrl.hostname !== 'res.cloudinary.com' ||
      !secureUrl.pathname.startsWith(`/${cloudName}/image/upload/`)
    ) {
      console.error('Cloudinary profile photo upload response failed validation', publicId);
      try {
        await this.delete(publicId);
      } catch (error) {
        console.error('Cloudinary profile photo cleanup failed', publicId, error);
      }
      throw new ServiceUnavailableException('The photo storage response could not be verified.');
    }

    return { publicId, url: secureUrl.toString() };
  }

  async delete(publicId: string): Promise<void> {
    const { cloudName, apiKey, apiSecret } = this.credentials();
    if (!/^rozgarlocal\/seeker-profile-photos\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/.test(publicId)) {
      throw new ServiceUnavailableException('The photo storage identifier is invalid.');
    }
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signedParams = {
      invalidate: 'true',
      public_id: publicId,
      timestamp,
      type: 'upload',
    };
    const signature = createHash('sha256')
      .update(
        Object.entries(signedParams)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, value]) => `${key}=${value}`)
          .join('&') + apiSecret,
      )
      .digest('hex');
    const form = new URLSearchParams({ ...signedParams, api_key: apiKey, signature });

    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
        { method: 'POST', body: form, signal: AbortSignal.timeout(15_000) },
      );
    } catch (error) {
      console.error('Cloudinary profile photo deletion outcome unknown', error);
      throw new ServiceUnavailableException('The photo could not be deleted. Please try again.');
    }
    if (!response.ok) {
      console.error('Cloudinary profile photo deletion failed', response.status);
      throw new ServiceUnavailableException('The photo could not be deleted. Please try again.');
    }

    let result: { result?: string };
    try {
      result = (await response.json()) as { result?: string };
    } catch (error) {
      console.error('Cloudinary profile photo deletion response was invalid', error);
      throw new ServiceUnavailableException('The photo could not be deleted. Please try again.');
    }
    if (result.result !== 'ok' && result.result !== 'not found') {
      console.error('Cloudinary profile photo deletion returned an unexpected result');
      throw new ServiceUnavailableException('The photo could not be deleted. Please try again.');
    }
  }

  private credentials() {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');
    if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName) || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Profile photo storage is not configured. Contact the platform administrator.',
      );
    }
    return { cloudName, apiKey, apiSecret };
  }
}
