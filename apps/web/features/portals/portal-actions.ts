'use server';

import { revalidatePath } from 'next/cache';
import {
  employerJobCreateSchema,
  employerJobsQuerySchema,
  employerJobUpdateSchema,
  jobSeekerSkillsQuerySchema,
  employerVerificationDocumentUploadSchema,
  MAX_JOB_SEEKER_PHOTO_BYTES,
  jobSeekerPhotoMimeTypes,
  createApplicationSchema,
  applicationPageQuerySchema,
  updateApplicationStatusSchema,
  savedJobsQuerySchema,
  publicSkillsQuerySchema,
  createReportSchema,
  notificationsQuerySchema,
} from '@repo/contracts';
import { z } from 'zod';
import { getCurrentUser } from '@/features/auth/current-user';
import {
  completeEmployerProfile,
  completeJobSeekerProfile,
  listJobSeekerSkills,
  PortalApiError,
  portalUpdateSchemas,
  saveEmployerProfile,
  saveJobSeekerProfile,
  uploadJobSeekerProfilePhoto,
  removeJobSeekerProfilePhoto,
  listEmployerJobs,
  getEmployerJob,
  createEmployerJob,
  updateEmployerJob,
  transitionEmployerJob,
  listEmployerVerificationDocuments,
  uploadEmployerVerificationDocument,
  submitEmployerVerification,
  deleteEmployerVerificationDocument,
  applyToJob,
  listJobSeekerApplications,
  withdrawJobSeekerApplication,
  listEmployerApplications,
  updateEmployerApplicationStatus,
  listJobSeekerSavedJobs,
  saveJobSeekerJob,
  removeJobSeekerSavedJob,
  createUserReport,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getAccountDeletionBlockers,
} from './portal-api';
import { listPublicSkills } from '@/features/jobs/public-jobs-api';

export type PortalActionResult<T> =
  { ok: true; data: T } | { ok: false; message: string; status: number };

async function perform<T>(operation: () => Promise<T>): Promise<PortalActionResult<T>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error) {
    if (error instanceof PortalApiError) {
      return { ok: false, message: error.message, status: error.status };
    }
    console.error('Portal action failed', error);
    return {
      ok: false,
      message: 'The request could not be completed. Please try again.',
      status: 0,
    };
  }
}

export async function saveEmployerProfileAction(input: unknown) {
  const parsed = portalUpdateSchemas.employer.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      status: 400,
      message: parsed.error.issues[0]?.message ?? 'Check the submitted information.',
    };
  const result = await perform(() => saveEmployerProfile(parsed.data));
  if (result.ok) revalidatePath('/employer');
  return result;
}

export async function completeEmployerProfileAction() {
  const result = await perform(completeEmployerProfile);
  if (result.ok) revalidatePath('/employer');
  return result;
}

export async function listEmployerVerificationDocumentsAction() {
  return perform(listEmployerVerificationDocuments);
}

export async function uploadEmployerVerificationDocumentAction(input: unknown) {
  const parsed = employerVerificationDocumentUploadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400,
      message: parsed.error.issues[0]?.message ?? 'Check the document and try again.',
    };
  }
  const result = await perform(() => uploadEmployerVerificationDocument(parsed.data));
  if (result.ok) revalidatePath('/employer/verification');
  return result;
}

export async function submitEmployerVerificationAction() {
  const result = await perform(submitEmployerVerification);
  if (result.ok) revalidatePath('/employer/verification');
  return result;
}

export async function deleteEmployerVerificationDocumentAction(documentId: string) {
  if (!z.uuid().safeParse(documentId).success) {
    return {
      ok: false as const,
      status: 400,
      message: 'Invalid document.',
    };
  }
  const result = await perform(() => deleteEmployerVerificationDocument(documentId));
  if (result.ok) revalidatePath('/employer/verification');
  return result;
}

export async function saveJobSeekerProfileAction(input: unknown) {
  const parsed = portalUpdateSchemas.jobSeeker.safeParse(input);
  if (!parsed.success)
    return {
      ok: false as const,
      status: 400,
      message: parsed.error.issues[0]?.message ?? 'Check the submitted information.',
    };
  const result = await perform(() => saveJobSeekerProfile(parsed.data));
  if (result.ok) revalidatePath('/job-seeker');
  return result;
}

export async function uploadJobSeekerProfilePhotoAction(input: unknown) {
  const photo = input instanceof FormData ? input.get('photo') : null;
  if (
    !(photo instanceof File) ||
    !jobSeekerPhotoMimeTypes.some((type) => type === photo.type) ||
    photo.size === 0 ||
    photo.size > MAX_JOB_SEEKER_PHOTO_BYTES
  ) {
    return {
      ok: false as const,
      status: 400,
      message: 'Choose a supported image up to 5 MiB.',
    };
  }
  const body = new FormData();
  body.set('photo', photo);
  const result = await perform(() => uploadJobSeekerProfilePhoto(body));
  if (result.ok) {
    revalidatePath('/job-seeker');
    revalidatePath('/employer');
  }
  return result;
}

export async function removeJobSeekerProfilePhotoAction() {
  const result = await perform(removeJobSeekerProfilePhoto);
  if (result.ok) {
    revalidatePath('/job-seeker');
    revalidatePath('/employer');
  }
  return result;
}

export async function completeJobSeekerProfileAction() {
  const result = await perform(completeJobSeekerProfile);
  if (result.ok) revalidatePath('/job-seeker');
  return result;
}

export async function searchSkillsAction(input: unknown) {
  const query = jobSeekerSkillsQuerySchema.safeParse(input);
  if (!query.success)
    return { ok: false as const, status: 400, message: 'Check the search and page parameters.' };
  return perform(() => listJobSeekerSkills(query.data));
}

export async function listPublicSkillsAction(input: unknown) {
  const query = publicSkillsQuerySchema.safeParse(input);
  if (!query.success) {
    return { ok: false as const, status: 400, message: 'Check the skill search parameters.' };
  }
  return perform(() => listPublicSkills(query.data));
}

const invalidJobRequest = { ok: false as const, status: 400, message: 'Check the job details.' };

export async function listEmployerJobsAction(input: unknown) {
  const query = employerJobsQuerySchema.safeParse(input);
  return query.success ? perform(() => listEmployerJobs(query.data)) : invalidJobRequest;
}

export async function getEmployerJobAction(id: string) {
  return z.uuid().safeParse(id).success ? perform(() => getEmployerJob(id)) : invalidJobRequest;
}

export async function createEmployerJobAction(input: unknown) {
  const parsed = employerJobCreateSchema.safeParse(input);
  if (!parsed.success) return invalidJobRequest;
  const result = await perform(() => createEmployerJob(parsed.data));
  if (result.ok) revalidatePath('/employer/jobs');
  return result;
}

export async function updateEmployerJobAction(id: string, input: unknown) {
  const parsed = employerJobUpdateSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) return invalidJobRequest;
  const result = await perform(() => updateEmployerJob(id, parsed.data));
  if (result.ok) revalidatePath('/employer/jobs');
  return result;
}

export async function transitionEmployerJobAction(
  id: string,
  action: 'publish' | 'pause' | 'close' | 'fill',
) {
  if (!z.uuid().safeParse(id).success || !['publish', 'pause', 'close', 'fill'].includes(action)) {
    return invalidJobRequest;
  }
  const result = await perform(() => transitionEmployerJob(id, action));
  if (result.ok) revalidatePath('/employer/jobs');
  return result;
}

export async function applyToJobAction(jobId: string, input: unknown) {
  const parsedId = z.uuid().safeParse(jobId);
  const parsedInput = createApplicationSchema.safeParse(input);
  if (!parsedId.success || !parsedInput.success) {
    return {
      ok: false as const,
      status: 400,
      message: 'Check the application details.',
    };
  }
  const result = await perform(() => applyToJob(jobId, parsedInput.data));
  if (result.ok) {
    revalidatePath('/job-seeker/applications');
    revalidatePath(`/jobs/${jobId}`);
  }
  return result;
}

export async function listJobSeekerApplicationsAction(input: unknown) {
  const parsed = applicationPageQuerySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the page parameters.' };
  }
  return perform(() => listJobSeekerApplications(parsed.data.page, parsed.data.pageSize));
}

export async function withdrawJobSeekerApplicationAction(id: string) {
  if (!z.uuid().safeParse(id).success) {
    return { ok: false as const, status: 400, message: 'Invalid application.' };
  }
  const result = await perform(() => withdrawJobSeekerApplication(id));
  if (result.ok) revalidatePath('/job-seeker/applications');
  return result;
}

export async function listEmployerApplicationsAction(jobId: string, input: unknown) {
  const parsedId = z.uuid().safeParse(jobId);
  const parsed = applicationPageQuerySchema.safeParse(input);
  if (!parsedId.success || !parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the application query.' };
  }
  return perform(() => listEmployerApplications(jobId, parsed.data.page, parsed.data.pageSize));
}

export async function updateEmployerApplicationStatusAction(id: string, input: unknown) {
  const parsedId = z.uuid().safeParse(id);
  const parsed = updateApplicationStatusSchema.safeParse(input);
  if (!parsedId.success || !parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the application status.' };
  }
  const result = await perform(() => updateEmployerApplicationStatus(id, parsed.data));
  if (result.ok) {
    revalidatePath('/employer/jobs');
    revalidatePath('/job-seeker/applications');
  }
  return result;
}

export async function listJobSeekerSavedJobsAction(input: unknown) {
  const parsed = savedJobsQuerySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the page parameters.' };
  }
  return perform(() => listJobSeekerSavedJobs(parsed.data));
}

export async function saveJobSeekerJobAction(jobId: string) {
  if (!z.uuid().safeParse(jobId).success) {
    return { ok: false as const, status: 400, message: 'Invalid job.' };
  }
  const result = await perform(() => saveJobSeekerJob(jobId));
  if (result.ok) {
    revalidatePath('/job-seeker/saved-jobs');
    revalidatePath(`/jobs/${jobId}`);
  }
  return result;
}

export async function removeJobSeekerSavedJobAction(jobId: string) {
  if (!z.uuid().safeParse(jobId).success) {
    return { ok: false as const, status: 400, message: 'Invalid job.' };
  }
  const result = await perform(() => removeJobSeekerSavedJob(jobId));
  if (result.ok) {
    revalidatePath('/job-seeker/saved-jobs');
    revalidatePath(`/jobs/${jobId}`);
  }
  return result;
}

export async function submitUserReportAction(input: unknown) {
  const parsed = createReportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the report details and target.' };
  }
  return perform(() => createUserReport(parsed.data));
}

export async function listNotificationsAction(input: unknown) {
  const parsed = notificationsQuerySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, status: 400, message: 'Check the page parameters.' };
  }
  return perform(() => listNotifications(parsed.data));
}

export async function markNotificationReadAction(id: string) {
  if (!z.uuid().safeParse(id).success) {
    return { ok: false as const, status: 400, message: 'Invalid notification.' };
  }
  return perform(() => markNotificationRead(id));
}

export async function markAllNotificationsReadAction() {
  return perform(markAllNotificationsRead);
}

export async function getAccountDeletionBlockersAction() {
  return perform(getAccountDeletionBlockers);
}

export async function getWorkspacePathAction(): Promise<
  '/employer' | '/job-seeker' | '/admin' | '/'
> {
  const session = await getCurrentUser();
  if (session.state === 'unavailable') throw new Error('Workspace session lookup unavailable');
  if (session.state !== 'signed-in') return '/';
  if (session.user.role === 'EMPLOYER') return '/employer';
  if (session.user.role === 'JOB_SEEKER') return '/job-seeker';
  return '/admin';
}
