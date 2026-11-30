type OpenApiOperation = {
  summary?: string;
  security?: unknown[];
  responses: Record<string, object>;
};

const httpMethods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace']);

const explicitSummaries: Record<string, string> = {
  'GET /': 'Get API status',
  'GET /health': 'Get API health',
  'GET /employers/me': 'Get employer profile',
  'PUT /employers/me': 'Update employer profile',
  'GET /employers/me/jobs': 'List employer jobs',
  'GET /employers/me/jobs/{id}': 'Get employer job',
  'GET /employers/me/verification': 'Get employer verification status',
  'GET /employers/me/verification/documents': 'List verification documents',
  'POST /employers/me/verification/documents': 'Upload verification document',
  'DELETE /employers/me/verification/documents/{documentId}': 'Delete verification document',
  'POST /employers/me/verification/submit': 'Submit verification',
  'POST /jobs': 'Create job',
  'PATCH /jobs/{id}': 'Update job',
  'GET /job-seeker/profile': 'Get job seeker profile',
  'PUT /job-seeker/profile': 'Update job seeker profile',
  'GET /job-seeker/skills': 'List skills',
  'GET /job-seeker/applications': 'List job seeker applications',
  'GET /job-seeker/saved-jobs': 'List saved jobs',
  'PUT /job-seeker/saved-jobs/{jobId}': 'Save job',
  'DELETE /job-seeker/saved-jobs/{jobId}': 'Remove saved job',
  'GET /admin/dashboard': 'Get admin dashboard',
  'GET /admin/employer-verifications': 'List employer verifications',
  'GET /admin/employer-verifications/{id}': 'Get employer verification',
  'PATCH /admin/employer-verifications/{id}': 'Review employer verification',
  'PATCH /admin/employer-verifications/{id}/documents/{documentId}': 'Review verification document',
  'GET /admin/jobs': 'List jobs for moderation',
  'GET /admin/jobs/{id}': 'Get job for moderation',
  'GET /admin/reports': 'List reports',
  'GET /admin/reports/{id}': 'Get report',
  'PATCH /admin/reports/{id}': 'Review report',
  'GET /admin/audit-logs': 'List audit logs',
  'GET /notifications': 'List notifications',
  'POST /notifications/{id}/read': 'Mark notification read',
  'POST /notifications/read-all': 'Mark all notifications read',
  'GET /account-deletion': 'Get account deletion request',
  'POST /auth/register': 'Register an account',
  'POST /auth/verify-email': 'Verify an email address',
  'POST /auth/resend-verification': 'Resend email verification',
  'POST /auth/login': 'Log in',
  'POST /auth/google': 'Sign in with Google',
  'POST /auth/refresh': 'Refresh the session',
  'POST /auth/logout': 'Log out',
  'GET /auth/me': 'Get the current account',
  'PATCH /auth/preferences': 'Update account preferences',
  'POST /auth/forgot-password': 'Request a password reset',
  'POST /auth/reset-password': 'Reset a password',
  'POST /account-deletion': 'Request account deletion',
  'POST /account-deletion/confirm': 'Confirm account deletion',
  'POST /account-deletion/cancel': 'Cancel account deletion',
  'POST /reports': 'Submit a report',
};

const resourceLabels: Record<string, string> = {
  'account-deletion': 'account deletion',
  'audit-logs': 'audit logs',
  'employer-verifications': 'employer verification',
  'job-categories': 'job categories',
  'job-seeker': 'job seeker',
  'saved-jobs': 'saved jobs',
};

const actionSummaries: Record<string, string> = {
  status: 'Update application status',
  publish: 'Publish job',
  pause: 'Pause job',
  close: 'Close job',
  fill: 'Mark job filled',
  complete: 'Complete profile',
  submit: 'Submit verification',
  withdraw: 'Withdraw application',
  'read-all': 'Mark all notifications read',
  read: 'Mark notification read',
  moderation: 'Update job moderation',
  access: 'Request secure document access',
  applications: 'Create application',
};

const commonResponses: Record<string, string> = {
  '400': 'The request is invalid or fails validation.',
  '500': 'An unexpected server error occurred.',
};

function isOpenApiOperation(value: unknown): value is OpenApiOperation {
  return (
    typeof value === 'object' &&
    value !== null &&
    'responses' in value &&
    typeof value.responses === 'object' &&
    value.responses !== null &&
    !Array.isArray(value.responses)
  );
}

function normalizePath(path: string): string {
  return path.replace(/^\/api\/v\d+(?=\/|$)/, '') || '/';
}

function singularize(resource: string): string {
  const knownSingulars: Record<string, string> = {
    'audit logs': 'audit log',
    'employer verification': 'employer verification',
    'job categories': 'job category',
    jobs: 'job',
    applications: 'application',
    notifications: 'notification',
    reports: 'report',
    skills: 'skill',
    'saved jobs': 'saved job',
    users: 'user',
  };
  return knownSingulars[resource] ?? resource;
}

function summarizeOperation(method: string, path: string): string {
  const normalizedPath = normalizePath(path);
  const methodAndPath = `${method.toUpperCase()} ${normalizedPath}`;
  const explicitSummary = explicitSummaries[methodAndPath];
  if (explicitSummary) return explicitSummary;

  const segments = normalizedPath.split('/').filter(Boolean);
  const finalSegment = segments[segments.length - 1] ?? '';
  const actionSummary = actionSummaries[finalSegment];
  if (actionSummary) return actionSummary;

  const resourceSegment = [...segments]
    .reverse()
    .find((segment) => !segment.startsWith('{') && segment !== 'public' && segment !== 'admin');
  const resource = resourceLabels[resourceSegment ?? ''] ?? resourceSegment ?? 'API';
  const singularResource = singularize(resource);
  const hasResourceId = segments[segments.length - 1]?.startsWith('{') ?? false;

  if (method === 'get') {
    if (normalizedPath === '/health') return 'Get API health';
    return `${hasResourceId ? 'Get' : 'List'} ${hasResourceId ? singularResource : resource}`;
  }
  if (method === 'post') return `Create ${singularResource}`;
  if (method === 'put' || method === 'patch') {
    if (finalSegment === 'status') return 'Update application status';
    return `Update ${singularResource}`;
  }
  if (method === 'delete') {
    return `${segments.includes('saved-jobs') ? 'Remove' : 'Delete'} ${singularResource}`;
  }
  return `${method.toUpperCase()} ${resource}`;
}

export function addCommonOpenApiDocumentation<T extends { paths: object }>(document: T): T {
  for (const [path, pathItem] of Object.entries(document.paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;

    for (const [method, rawOperation] of Object.entries(pathItem)) {
      if (!httpMethods.has(method.toLowerCase()) || !isOpenApiOperation(rawOperation)) continue;

      rawOperation.summary ??= summarizeOperation(method, path);
      for (const [status, description] of Object.entries(commonResponses)) {
        rawOperation.responses[status] ??= { description };
      }

      if (rawOperation.security?.length) {
        rawOperation.responses['401'] ??= { description: 'Authentication is required.' };
        rawOperation.responses['403'] ??= { description: 'The account is not authorized.' };
      }
      if (path.includes('{')) {
        rawOperation.responses['404'] ??= { description: 'The requested resource was not found.' };
      }
      if (['post', 'put', 'patch', 'delete'].includes(method.toLowerCase())) {
        rawOperation.responses['409'] ??= {
          description: 'The requested change conflicts with the current resource state.',
        };
      }
    }
  }
  return document;
}
