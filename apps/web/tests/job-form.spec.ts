import { expect, test } from '@playwright/test';
import {
  jobFormDefaults,
  jobFormSchema,
  toJobInput,
  toJobUpdate,
} from '../features/portals/job-form-schema';

test('job form validates required information and salary ranges', () => {
  const values = { ...jobFormDefaults(), title: 'Cook', description: 'Prepare meals' };
  expect(jobFormSchema.safeParse(values).success).toBe(true);
  expect(jobFormSchema.safeParse({ ...values, title: ' ' }).success).toBe(false);
  expect(jobFormSchema.safeParse({ ...values, salaryMin: '100', salaryMax: '99' }).success).toBe(
    false,
  );
  expect(jobFormSchema.safeParse({ ...values, salaryMin: '1.999' }).success).toBe(false);
  expect(jobFormSchema.safeParse({ ...values, openings: '0' }).success).toBe(false);
  expect(jobFormSchema.safeParse({ ...values, categoryId: 'not-a-uuid' }).success).toBe(false);
  const tooManySkills = Array.from(
    { length: 51 },
    (_, index) => `01900000-0000-7000-8000-${String(index).padStart(12, '0')}`,
  );
  expect(jobFormSchema.safeParse({ ...values, skillIds: tooManySkills }).success).toBe(false);
});

test('job updates send only changed fields and preserve untouched expiry, category and skills', () => {
  const values = {
    ...jobFormDefaults(),
    title: 'Updated',
    description: 'Prepare meals',
    salaryMin: '',
    expiresAt: '2027-01-01T10:00',
    categoryId: '01900000-0000-7000-8000-000000000001',
    skillIds: ['01900000-0000-7000-8000-000000000002'],
  };
  expect(toJobUpdate(values, { title: true, salaryMin: true })).toEqual({
    title: 'Updated',
    salaryMin: null,
  });
  expect(toJobInput(values)).toMatchObject({
    title: 'Updated',
    salaryMin: null,
    openings: 1,
    categoryId: '01900000-0000-7000-8000-000000000001',
    skillIds: ['01900000-0000-7000-8000-000000000002'],
  });
  expect(toJobUpdate(values, { title: true })).not.toHaveProperty('skillIds');
  expect(toJobUpdate(values, { title: true })).not.toHaveProperty('categoryId');
  expect(toJobUpdate(values, { categoryId: true, skillIds: true })).toEqual({
    categoryId: '01900000-0000-7000-8000-000000000001',
    skillIds: ['01900000-0000-7000-8000-000000000002'],
  });
});
