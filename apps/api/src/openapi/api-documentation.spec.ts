import { addCommonOpenApiDocumentation } from '@/openapi/api-documentation.js';

describe('addCommonOpenApiDocumentation', () => {
  it('adds summaries and common responses without replacing existing documentation', () => {
    const document = {
      paths: {
        '/api/v1/public/jobs': {
          get: {
            responses: { '200': { description: 'Job search results' } },
          },
        },
        '/api/v1/jobs/{id}/publish': {
          post: {
            security: [{ 'access-token': [] }],
            responses: { '204': { description: 'Published' } },
          },
        },
        '/api/v1/job-seeker/applications/{id}/status': {
          patch: { responses: { '200': { description: 'Status updated' } } },
        },
      },
    };

    expect(addCommonOpenApiDocumentation(document)).toBe(document);
    expect(document.paths['/api/v1/public/jobs'].get).toMatchObject({
      summary: 'List jobs',
      responses: {
        '200': { description: 'Job search results' },
        '400': { description: 'The request is invalid or fails validation.' },
        '500': { description: 'An unexpected server error occurred.' },
      },
    });
    expect(document.paths['/api/v1/jobs/{id}/publish'].post).toMatchObject({
      summary: 'Publish job',
      responses: {
        '401': { description: 'Authentication is required.' },
        '403': { description: 'The account is not authorized.' },
        '404': { description: 'The requested resource was not found.' },
        '409': { description: 'The requested change conflicts with the current resource state.' },
      },
    });
    expect(document.paths['/api/v1/job-seeker/applications/{id}/status'].patch).toMatchObject({
      summary: 'Update application status',
    });
  });
});
