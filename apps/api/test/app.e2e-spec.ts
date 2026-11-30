import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { healthResponseSchema } from '@repo/contracts';
import { configureApi } from '../src/api-setup.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApi(app);
    await app.init();
  });

  it('/api/v1 (GET)', () => {
    return request(app.getHttpServer()).get('/api/v1').expect(200).expect('Hello World!');
  });

  it('/api/v1/health returns the shared health contract', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'ok' });
  });

  it('/health is not exposed outside the versioned API', async () => {
    await request(app.getHttpServer()).get('/health').expect(404);
  });

  it('/api/v1/docs-json exposes versioned OpenAPI paths', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/docs-json').expect(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.paths).toHaveProperty('/api/v1/health');
    expect(
      Object.keys(response.body.paths).every(
        (path) => path === '/api/v1' || path.startsWith('/api/v1/'),
      ),
    ).toBe(true);

    const login = response.body.paths['/api/v1/auth/login'].post;
    expect(login.tags).toContain('Authentication');
    expect(login.requestBody.content['application/json'].schema.type).toBe('object');
    expect(login.responses['200'].content['application/json'].schema.type).toBe('object');

    const publicJobs = response.body.paths['/api/v1/public/jobs'].get;
    const pageParameter = publicJobs.parameters.find(
      ({ name }: { name: string }) => name === 'page',
    );
    expect(pageParameter.required).toBe(false);
    expect(pageParameter.schema.type).toBe('integer');
    expect(publicJobs.responses['200'].content['application/json'].schema.type).toBe('object');

    const jobSeekerProfile = response.body.paths['/api/v1/job-seeker/profile'].get;
    expect(jobSeekerProfile.security).toEqual([{ 'access-token': [] }]);
    expect(response.body.components.securitySchemes['access-token']).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
