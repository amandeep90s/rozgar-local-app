import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { z } from 'zod';
import {
  employerProfileResponseSchema,
  employerProfileUpdateSchema,
  employerVerificationResponseSchema,
  employerVerificationDocumentUploadSchema,
  employerVerificationDocumentListResponseSchema,
  employerVerificationDocumentResponseSchema,
  employerJobResponseSchema,
  employerJobListResponseSchema,
  employerJobsQuerySchema,
  jobSeekerProfileResponseSchema,
  jobSeekerProfileUpdateSchema,
  jobSeekerSkillsResponseSchema,
  jobSeekerSkillsQuerySchema,
  savedJobsQuerySchema,
  applicationResponseSchema,
  applicationPageQuerySchema,
  seekerApplicationListResponseSchema,
  employerApplicationListResponseSchema,
  savedJobListResponseSchema,
  savedJobStateSchema,
  reportSubmissionResponseSchema,
  notificationsQuerySchema,
  notificationsListResponseSchema,
  notificationReadResponseSchema,
  notificationsReadAllResponseSchema,
  accountDeletionResponseSchema,
  type EmployerProfileUpdate,
  type JobSeekerProfileUpdate,
  type JobSeekerSkillsQuery,
  type EmployerJobCreate,
  type EmployerJobUpdate,
  type EmployerJobsQuery,
  type CreateApplication,
  type UpdateApplicationStatus,
  type SavedJobsQuery,
  type CreateReport,
  type NotificationsQuery,
} from '@repo/contracts';
import { authApiFetch } from '@/lib/auth-api';
import { accessCookie } from '@/features/auth/session-cookies';

export class PortalApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'PortalApiError';
  }
}

async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  init: RequestInit = {},
  jobs = false,
  applications = false,
  savedJobs = false,
  reports = false,
  notifications = false,
  accountDeletion = false,
) {
  const token = (await cookies()).get(accessCookie)?.value;
  if (!token) throw new PortalApiError(401, 'Your session has expired. Sign in again.');
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await authApiFetch(path, { ...init, headers, cache: 'no-store' });
  } catch (error) {
    console.error('Portal API request failed', error);
    throw new PortalApiError(0, 'The service is temporarily unavailable. Please try again.');
  }
  if (!response.ok) {
    const message = accountDeletion
      ? response.status === 401
        ? 'Your session has expired. Sign in again.'
        : response.status === 403
          ? 'You are not allowed to manage this deletion request.'
          : response.status === 404
            ? 'The deletion request could not be found.'
            : response.status === 409
              ? 'The deletion request has changed and cannot be updated.'
              : 'Account deletion requests are temporarily unavailable. Please try again.'
      : notifications
        ? response.status === 401
          ? 'Your session has expired. Sign in again.'
          : response.status === 403
            ? 'You are not allowed to view these notifications.'
            : response.status === 404
              ? 'The notification could not be found.'
              : 'Notifications are temporarily unavailable. Please try again.'
        : reports
          ? response.status === 401
            ? 'Sign in to submit a report.'
            : response.status === 403
              ? 'You are not allowed to submit this report.'
              : response.status === 404
                ? 'The report target could not be found.'
                : response.status === 400
                  ? 'Check the report details and target.'
                  : 'The report could not be submitted. Please try again.'
          : savedJobs
            ? response.status === 401
              ? 'Your session has expired. Sign in again.'
              : response.status === 403
                ? 'A job seeker account is required for this action.'
                : response.status === 404
                  ? 'The job could not be found.'
                  : response.status === 409
                    ? 'This job is no longer available to save.'
                    : 'Saved jobs are temporarily unavailable. Please try again.'
            : applications
              ? response.status === 401
                ? 'Your session has expired. Sign in again.'
                : response.status === 403
                  ? 'A job seeker or employer account is required for this action.'
                  : response.status === 404
                    ? 'The job or application could not be found.'
                    : response.status === 409
                      ? 'The application already exists or this action is no longer available.'
                      : response.status === 400
                        ? 'Complete your job seeker profile and check the application details.'
                        : 'The application service is temporarily unavailable.'
              : jobs
                ? response.status === 401
                  ? 'Your session has expired. Sign in again.'
                  : response.status === 403
                    ? 'You are not allowed to perform this action.'
                    : response.status === 404
                      ? 'Job not found.'
                      : response.status === 409
                        ? 'The job has changed or cannot be updated in its current state.'
                        : response.status === 400
                          ? 'Check the job details and expiry date.'
                          : 'The service is temporarily unavailable. Please try again.'
                : response.status === 401
                  ? 'Your session has expired. Sign in again.'
                  : response.status === 403
                    ? 'This workspace is not available for your account.'
                    : response.status === 400 || response.status === 409
                      ? 'Check the submitted information. Business identity changes are restricted after verification submission.'
                      : 'The service is temporarily unavailable. Please try again.';
    throw new PortalApiError(response.status, message);
  }
  let payload: unknown;
  if (response.status === 204) payload = {};
  else {
    try {
      payload = await response.json();
    } catch (error) {
      console.error('Portal API returned invalid JSON', error);
      throw new PortalApiError(502, 'The service returned an invalid response.');
    }
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`Portal API response did not match its contract: ${path}`);
    throw new PortalApiError(502, 'The service returned an invalid response.');
  }
  return parsed.data;
}

async function optionalProfile<T>(operation: () => Promise<T>): Promise<T | null> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof PortalApiError && error.status === 404) return null;
    throw error;
  }
}

export const getEmployerProfile = cache(() =>
  optionalProfile(() => request('/employers/me', employerProfileResponseSchema)),
);
export const getEmployerVerification = () =>
  request('/employers/me/verification', employerVerificationResponseSchema);
export const listEmployerVerificationDocuments = () =>
  request('/employers/me/verification/documents', employerVerificationDocumentListResponseSchema);
export const uploadEmployerVerificationDocument = (
  body: z.infer<typeof employerVerificationDocumentUploadSchema>,
) =>
  request('/employers/me/verification/documents', employerVerificationDocumentResponseSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
export const submitEmployerVerification = () =>
  request('/employers/me/verification/submit', employerProfileResponseSchema, {
    method: 'POST',
  });
export const deleteEmployerVerificationDocument = (documentId: string) =>
  request(
    `/employers/me/verification/documents/${encodeURIComponent(documentId)}`,
    z.strictObject({}),
    { method: 'DELETE' },
  );
export const saveEmployerProfile = (body: EmployerProfileUpdate) =>
  request('/employers/me', employerProfileResponseSchema, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
export const completeEmployerProfile = () =>
  request('/employers/me/complete', employerProfileResponseSchema, { method: 'POST' });
export const getJobSeekerProfile = cache(() =>
  optionalProfile(() => request('/job-seeker/profile', jobSeekerProfileResponseSchema)),
);
export const saveJobSeekerProfile = (body: JobSeekerProfileUpdate) =>
  request('/job-seeker/profile', jobSeekerProfileResponseSchema, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
export const completeJobSeekerProfile = () =>
  request('/job-seeker/profile/complete', jobSeekerProfileResponseSchema, { method: 'POST' });
export const applyToJob = (jobId: string, body: CreateApplication) =>
  request(
    `/job-seeker/jobs/${encodeURIComponent(jobId)}/applications`,
    applicationResponseSchema,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    false,
    true,
  );
export const listJobSeekerApplications = (page = 1, pageSize = 20) => {
  const query = applicationPageQuerySchema.parse({ page, pageSize });
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return request(
    `/job-seeker/applications?${params}`,
    seekerApplicationListResponseSchema,
    {},
    false,
    true,
  );
};
export const withdrawJobSeekerApplication = (id: string) =>
  request(
    `/job-seeker/applications/${encodeURIComponent(id)}/withdraw`,
    applicationResponseSchema,
    {
      method: 'POST',
    },
    false,
    true,
  );
export const listEmployerApplications = (jobId: string, page = 1, pageSize = 20) => {
  const query = applicationPageQuerySchema.parse({ page, pageSize });
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return request(
    `/employers/me/jobs/${encodeURIComponent(jobId)}/applications?${params}`,
    employerApplicationListResponseSchema,
    {},
    true,
    true,
  );
};
export const updateEmployerApplicationStatus = (id: string, body: UpdateApplicationStatus) =>
  request(
    `/employers/me/applications/${encodeURIComponent(id)}/status`,
    applicationResponseSchema,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    true,
    true,
  );
export const listJobSeekerSavedJobs = (input: SavedJobsQuery = { page: 1, pageSize: 20 }) => {
  const query = savedJobsQuerySchema.parse(input);
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return request(
    `/job-seeker/saved-jobs?${params}`,
    savedJobListResponseSchema,
    {},
    false,
    false,
    true,
  );
};
export const getJobSeekerSavedJobState = (jobId: string) =>
  request(
    `/job-seeker/saved-jobs/${encodeURIComponent(jobId)}`,
    savedJobStateSchema,
    {},
    false,
    false,
    true,
  );
export const saveJobSeekerJob = (jobId: string) =>
  request(
    `/job-seeker/saved-jobs/${encodeURIComponent(jobId)}`,
    savedJobStateSchema,
    { method: 'PUT' },
    false,
    false,
    true,
  );
export const removeJobSeekerSavedJob = (jobId: string) =>
  request(
    `/job-seeker/saved-jobs/${encodeURIComponent(jobId)}`,
    savedJobStateSchema,
    { method: 'DELETE' },
    false,
    false,
    true,
  );
export const listJobSeekerSkills = (input: JobSeekerSkillsQuery) => {
  const query = jobSeekerSkillsQuerySchema.parse(input);
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.search) params.set('search', query.search);
  return request(`/job-seeker/skills?${params}`, jobSeekerSkillsResponseSchema);
};

export const listEmployerJobs = (input: EmployerJobsQuery) => {
  const query = employerJobsQuerySchema.parse(input);
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return request(`/employers/me/jobs?${params}`, employerJobListResponseSchema, {}, true);
};
export const getEmployerJob = (id: string) =>
  request(`/employers/me/jobs/${encodeURIComponent(id)}`, employerJobResponseSchema, {}, true);
export const createEmployerJob = (body: EmployerJobCreate) =>
  request(
    '/jobs',
    employerJobResponseSchema,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    true,
  );
export const updateEmployerJob = (id: string, body: EmployerJobUpdate) =>
  request(
    `/jobs/${encodeURIComponent(id)}`,
    employerJobResponseSchema,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    true,
  );
export const transitionEmployerJob = (id: string, action: 'publish' | 'pause' | 'close' | 'fill') =>
  request(
    `/jobs/${encodeURIComponent(id)}/${action}`,
    employerJobResponseSchema,
    { method: 'POST' },
    true,
  );
export const createUserReport = (body: CreateReport) =>
  request(
    '/reports',
    reportSubmissionResponseSchema,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    false,
    false,
    false,
    true,
  );

export const listNotifications = (input: NotificationsQuery) => {
  const query = notificationsQuerySchema.parse(input);
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return request(
    `/notifications?${params}`,
    notificationsListResponseSchema,
    {},
    false,
    false,
    false,
    false,
    true,
  );
};

export const markNotificationRead = (id: string) =>
  request(
    `/notifications/${encodeURIComponent(id)}/read`,
    notificationReadResponseSchema,
    { method: 'POST' },
    false,
    false,
    false,
    false,
    true,
  );

export const markAllNotificationsRead = () =>
  request(
    '/notifications/read-all',
    notificationsReadAllResponseSchema,
    { method: 'POST' },
    false,
    false,
    false,
    false,
    true,
  );

export const getAccountDeletion = () =>
  request(
    '/account-deletion',
    accountDeletionResponseSchema,
    {},
    false,
    false,
    false,
    false,
    false,
    true,
  );

export const requestAccountDeletion = () =>
  request(
    '/account-deletion',
    accountDeletionResponseSchema,
    { method: 'POST' },
    false,
    false,
    false,
    false,
    false,
    true,
  );

export const confirmAccountDeletion = () =>
  request(
    '/account-deletion/confirm',
    accountDeletionResponseSchema,
    { method: 'POST' },
    false,
    false,
    false,
    false,
    false,
    true,
  );

export const cancelAccountDeletion = () =>
  request(
    '/account-deletion/cancel',
    accountDeletionResponseSchema,
    { method: 'POST' },
    false,
    false,
    false,
    false,
    false,
    true,
  );

export const portalUpdateSchemas = {
  employer: employerProfileUpdateSchema,
  jobSeeker: jobSeekerProfileUpdateSchema,
};
