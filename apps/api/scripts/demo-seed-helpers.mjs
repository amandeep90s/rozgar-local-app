export function assertReusableDemoAccounts(accounts, existingUsers, allowExisting) {
  if (existingUsers.length && !allowExisting) {
    throw new Error(
      'One or more demo email addresses already exist. Use a disposable database, then set SEED_DEMO_ALLOW_EXISTING_USERS=true only if those accounts are dedicated demo accounts.',
    );
  }
  for (const user of existingUsers) {
    const account = accounts.find((item) => item.email === user.email);
    if (
      !account ||
      user.primaryRole !== account.primaryRole ||
      user.status !== 'ACTIVE' ||
      user.deletedAt ||
      user.anonymizedAt
    ) {
      throw new Error(
        'An existing demo email belongs to an incompatible, inactive, deleted, or anonymized account. Use different demo email addresses.',
      );
    }
  }
}

export async function seedApplication(tx, input, appliedAt) {
  const { jobId, seekerProfileId, status, coverMessage, employerId, seekerId } = input;
  const existing = await tx.jobApplication.findUnique({
    where: { jobId_seekerProfileId: { jobId, seekerProfileId } },
    select: { id: true },
  });
  if (existing) return existing;

  const transitions = {
    APPLIED: [],
    REVIEWING: ['REVIEWING'],
    SHORTLISTED: ['REVIEWING', 'SHORTLISTED'],
  };
  const nextStatuses = transitions[status];
  if (!nextStatuses) throw new Error(`Unsupported demo application status: ${status}`);

  const application = await tx.jobApplication.create({
    data: { jobId, seekerProfileId, status, coverMessage, appliedAt },
  });
  const history = [
    { oldStatus: null, newStatus: 'APPLIED', changedById: seekerId },
    ...nextStatuses.map((newStatus, index) => ({
      oldStatus: index === 0 ? 'APPLIED' : nextStatuses[index - 1],
      newStatus,
      changedById: employerId,
    })),
  ];
  for (const [index, entry] of history.entries()) {
    await tx.applicationStatusHistory.create({
      data: {
        applicationId: application.id,
        ...entry,
        createdAt: new Date(appliedAt.getTime() + index * 1000),
      },
    });
  }
  return application;
}
