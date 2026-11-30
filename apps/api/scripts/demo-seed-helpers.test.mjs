import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertReusableDemoAccounts, seedApplication } from './demo-seed-helpers.mjs';

test('existing accounts require explicit opt-in and must have the expected active role', () => {
  const accounts = [{ email: 'demo@example.com', primaryRole: 'EMPLOYER' }];
  const existing = [{ ...accounts[0], status: 'ACTIVE', deletedAt: null, anonymizedAt: null }];
  assert.doesNotThrow(() => assertReusableDemoAccounts(accounts, [], false));
  assert.throws(() => assertReusableDemoAccounts(accounts, existing, false), /disposable database/);
  assert.doesNotThrow(() => assertReusableDemoAccounts(accounts, existing, true));
  assert.throws(
    () => assertReusableDemoAccounts(accounts, [{ ...existing[0], primaryRole: 'ADMIN' }], true),
    /incompatible/,
  );
  assert.throws(
    () => assertReusableDemoAccounts(accounts, [{ ...existing[0], deletedAt: new Date() }], true),
    /deleted/,
  );
  assert.throws(
    () => assertReusableDemoAccounts(accounts, [{ ...existing[0], status: 'SUSPENDED' }], true),
    /inactive/,
  );
  assert.throws(
    () =>
      assertReusableDemoAccounts(accounts, [{ ...existing[0], email: 'Demo@example.com' }], true),
    /incompatible/,
  );
});

test('creates an ordered, legal application history', async () => {
  const calls = [];
  const tx = {
    jobApplication: {
      findUnique: async () => null,
      create: async ({ data }) => ({ id: 'application', ...data }),
    },
    applicationStatusHistory: {
      create: async ({ data }) => calls.push(data),
    },
  };
  const appliedAt = new Date('2026-01-01T00:00:00Z');
  await seedApplication(
    tx,
    {
      jobId: 'job',
      seekerProfileId: 'profile',
      seekerId: 'seeker',
      employerId: 'employer',
      status: 'SHORTLISTED',
      coverMessage: 'Interested',
    },
    appliedAt,
  );
  assert.deepEqual(
    calls.map(({ oldStatus, newStatus, changedById }) => [oldStatus, newStatus, changedById]),
    [
      [null, 'APPLIED', 'seeker'],
      ['APPLIED', 'REVIEWING', 'employer'],
      ['REVIEWING', 'SHORTLISTED', 'employer'],
    ],
  );
  assert.deepEqual(
    calls.map(({ createdAt }) => createdAt.getTime()),
    [appliedAt.getTime(), appliedAt.getTime() + 1000, appliedAt.getTime() + 2000],
  );
});

test('does not overwrite an existing application or its history on a rerun', async () => {
  const tx = {
    jobApplication: {
      findUnique: async () => ({ id: 'existing' }),
      create: () => assert.fail('must not recreate an application'),
    },
    applicationStatusHistory: { create: () => assert.fail('must not modify history') },
  };
  const result = await seedApplication(
    tx,
    { jobId: 'job', seekerProfileId: 'profile', status: 'REVIEWING' },
    new Date(),
  );
  assert.deepEqual(result, { id: 'existing' });
});

test('rejects unsupported application fixtures before creating records', async () => {
  const tx = {
    jobApplication: {
      findUnique: async () => null,
      create: () => assert.fail('must not create an unsupported fixture'),
    },
  };
  await assert.rejects(
    seedApplication(tx, { jobId: 'job', seekerProfileId: 'profile', status: 'HIRED' }, new Date()),
    /Unsupported demo application status/,
  );
});
