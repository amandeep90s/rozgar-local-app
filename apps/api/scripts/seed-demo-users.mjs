import { argon2id, hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@repo/db/generated';
import { jobSeekerProfileUpdateSchema, loginRequestSchema } from '@repo/contracts';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assertReusableDemoAccounts, seedApplication } from './demo-seed-helpers.mjs';

const envPath = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required to seed demo data.`);
  return value;
}

function plusAddress(email, tag) {
  const [local, domain, ...rest] = email.split('@');
  if (!local || !domain || rest.length) throw new Error(`Invalid demo email address: ${email}`);
  return `${local}+${tag}@${domain}`;
}

function seedEmail(value) {
  const result = loginRequestSchema.shape.email.safeParse(value);
  if (!result.success) throw new Error('Each demo account must have a valid email address.');
  return result.data;
}

function seedPassword(name) {
  const result = loginRequestSchema.shape.password.safeParse(requiredEnv(name));
  if (!result.success)
    throw new Error(`${name} must be a valid login password (1-128 characters).`);
  return result.data;
}

function seedPhone(name, fallback) {
  const result = jobSeekerProfileUpdateSchema.shape.phone.safeParse(process.env[name] || fallback);
  if (!result.success || !result.data) throw new Error(`${name} must be a valid phone number.`);
  return result.data;
}

const connectionString = requiredEnv('DATABASE_URL');
const baseAccounts = [
  {
    key: 'admin',
    email: seedEmail(requiredEnv('SEED_ADMIN_EMAIL')),
    name: process.env.SEED_ADMIN_NAME?.trim() || 'Demo Admin',
    password: seedPassword('SEED_ADMIN_PASSWORD'),
    primaryRole: 'ADMIN',
  },
  {
    key: 'employer',
    email: seedEmail(requiredEnv('SEED_EMPLOYER_EMAIL')),
    name: process.env.SEED_EMPLOYER_NAME?.trim() || 'Demo Employer',
    password: seedPassword('SEED_EMPLOYER_PASSWORD'),
    primaryRole: 'EMPLOYER',
  },
  {
    key: 'jobSeeker',
    email: seedEmail(requiredEnv('SEED_JOB_SEEKER_EMAIL')),
    name: process.env.SEED_JOB_SEEKER_NAME?.trim() || 'Demo Job Seeker',
    password: seedPassword('SEED_JOB_SEEKER_PASSWORD'),
    primaryRole: 'JOB_SEEKER',
    phone: seedPhone('SEED_JOB_SEEKER_PHONE', '+1 202 555 0101'),
  },
];
const seedAccounts = [
  ...baseAccounts,
  {
    key: 'reviewEmployer',
    email: seedEmail(plusAddress(baseAccounts[1].email, 'verification-review')),
    name: 'Demo Employer Awaiting Review',
    password: baseAccounts[1].password,
    primaryRole: 'EMPLOYER',
  },
  {
    key: 'secondJobSeeker',
    email: seedEmail(plusAddress(baseAccounts[2].email, 'applicant-two')),
    name: 'Demo Applicant Two',
    password: baseAccounts[2].password,
    primaryRole: 'JOB_SEEKER',
    phone: seedPhone('SEED_SECOND_JOB_SEEKER_PHONE', '+1 202 555 0102'),
  },
];

if (new Set(seedAccounts.map(({ email }) => email.toLowerCase())).size !== seedAccounts.length) {
  throw new Error('Each demo account must use a different email address.');
}
const seedPhones = seedAccounts.flatMap(({ phone }) => (phone ? [phone] : []));
if (new Set(seedPhones).size !== seedPhones.length) {
  throw new Error('Each demo seeker must use a different phone number.');
}

const passwordHashes = await Promise.all(
  seedAccounts.map(({ password }) =>
    hash(password, { type: argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 }),
  ),
);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const now = new Date();
const day = 24 * 60 * 60 * 1000;
const dateDaysAgo = (days) => new Date(now.getTime() - days * day);
const dateDaysFromNow = (days) => new Date(now.getTime() + days * day);

async function findOrCreateLocation(tx, { name, slug, type, parentId = null, countryCode = null }) {
  const existing = await tx.location.findFirst({ where: { slug, type, parentId } });
  if (existing) {
    return tx.location.update({
      where: { id: existing.id },
      data: { name, countryCode, isActive: true },
    });
  }
  return tx.location.create({ data: { name, slug, type, parentId, countryCode } });
}

async function requireActiveSkill(tx, slug) {
  const skill = await tx.skill.findUnique({
    where: { slug },
    select: { id: true, isActive: true },
  });
  if (!skill) throw new Error(`Missing master-data skill "${slug}". Seed master data first.`);
  if (!skill.isActive) throw new Error(`Master-data skill "${slug}" is inactive.`);
  return skill;
}

async function upsertJob(tx, employerId, categoryId, locationId, input) {
  const { skillSlugs, ...jobInput } = input;
  const data = {
    ...jobInput,
    employerId,
    categoryId,
    locationId,
    publishedAt: ['PUBLISHED', 'PAUSED', 'EXPIRED'].includes(input.status) ? dateDaysAgo(12) : null,
    expiresAt:
      input.status === 'EXPIRED'
        ? dateDaysAgo(2)
        : ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'].includes(input.status)
          ? dateDaysFromNow(78)
          : null,
    closedAt: null,
    moderatedById: input.moderatedById ?? null,
    moderatedAt: input.moderatedAt ?? null,
    moderationNote: input.moderationNote ?? null,
  };
  const existing = await tx.job.findFirst({ where: { employerId, slug: input.slug } });
  const job = existing
    ? await tx.job.update({ where: { id: existing.id }, data })
    : await tx.job.create({ data });
  for (const skillSlug of skillSlugs) {
    const skill = await requireActiveSkill(tx, skillSlug);
    await tx.jobSkill.upsert({
      where: { jobId_skillId: { jobId: job.id, skillId: skill.id } },
      create: { jobId: job.id, skillId: skill.id },
      update: { isRequired: true },
    });
  }
  return job;
}

try {
  const seeded = await prisma.$transaction(
    async (tx) => {
      const users = {};
      const existingUsers = await tx.user.findMany({
        where: {
          OR: seedAccounts.map(({ email }) => ({ email: { equals: email, mode: 'insensitive' } })),
        },
        select: {
          id: true,
          email: true,
          primaryRole: true,
          status: true,
          deletedAt: true,
          anonymizedAt: true,
          phone: true,
        },
      });
      assertReusableDemoAccounts(
        seedAccounts,
        existingUsers,
        process.env.SEED_DEMO_ALLOW_EXISTING_USERS === 'true',
      );
      for (const account of seedAccounts) {
        if (!account.phone || existingUsers.find((user) => user.email === account.email)?.phone) {
          continue;
        }
        const owner = await tx.user.findUnique({
          where: { phone: account.phone },
          select: { id: true },
        });
        if (owner) {
          throw new Error(
            'A demo seeker phone number is already in use. Set distinct SEED_JOB_SEEKER_PHONE and SEED_SECOND_JOB_SEEKER_PHONE values.',
          );
        }
      }
      for (const [index, account] of seedAccounts.entries()) {
        const existingUser = existingUsers.find((item) => item.email === account.email);
        const select = { id: true, email: true, name: true, primaryRole: true, phone: true };
        let user;
        if (existingUser) {
          const updated = await tx.user.updateMany({
            where: {
              id: existingUser.id,
              email: account.email,
              primaryRole: account.primaryRole,
              status: 'ACTIVE',
              deletedAt: null,
              anonymizedAt: null,
            },
            data: {
              name: account.name,
              emailVerifiedAt: now,
              preferredLanguage: 'en',
            },
          });
          if (updated.count !== 1) {
            throw new Error(
              'An existing demo account changed during seeding. No records were seeded.',
            );
          }
          user = await tx.user.findUniqueOrThrow({ where: { id: existingUser.id }, select });
        } else {
          user = await tx.user.create({
            data: {
              email: account.email,
              name: account.name,
              primaryRole: account.primaryRole,
              status: 'ACTIVE',
              emailVerifiedAt: now,
              preferredLanguage: 'en',
              ...(account.phone ? { phone: account.phone } : {}),
            },
            select,
          });
        }
        if (account.phone && !user.phone) {
          await tx.user.update({ where: { id: user.id }, data: { phone: account.phone } });
        }
        await tx.passwordCredential.upsert({
          where: { userId: user.id },
          create: { userId: user.id, passwordHash: passwordHashes[index] },
          update: { passwordHash: passwordHashes[index], passwordChangedAt: now },
        });
        await tx.userAuthProvider.upsert({
          where: { userId_provider: { userId: user.id, provider: 'EMAIL_PASSWORD' } },
          create: { userId: user.id, provider: 'EMAIL_PASSWORD', providerUserId: user.id },
          update: { providerUserId: user.id },
        });
        users[account.key] = user;
      }

      const country = await findOrCreateLocation(tx, {
        name: 'India',
        slug: 'demo-india',
        type: 'COUNTRY',
        countryCode: 'IN',
      });
      const state = await findOrCreateLocation(tx, {
        name: 'Punjab',
        slug: 'demo-punjab',
        type: 'STATE',
        parentId: country.id,
        countryCode: 'IN',
      });
      const city = await findOrCreateLocation(tx, {
        name: 'Ludhiana',
        slug: 'demo-ludhiana',
        type: 'CITY',
        parentId: state.id,
        countryCode: 'IN',
      });
      const [retail, warehouse, delivery, hospitality] = await Promise.all(
        ['retail-sales', 'warehouse-logistics', 'driving-delivery', 'hospitality-food'].map(
          (slug) =>
            tx.jobCategory.findUnique({ where: { slug }, select: { id: true, isActive: true } }),
        ),
      );
      if (!retail || !warehouse || !delivery || !hospitality) {
        throw new Error('Missing master-data categories. Seed master data first.');
      }
      if ([retail, warehouse, delivery, hospitality].some((category) => !category.isActive)) {
        throw new Error('One or more demo master-data categories are inactive.');
      }

      const admin = users.admin;
      const verifiedEmployerUser = users.employer;
      const reviewEmployerUser = users.reviewEmployer;
      const seekerUser = users.jobSeeker;
      const secondSeekerUser = users.secondJobSeeker;
      const employer = await tx.employerProfile.upsert({
        where: { userId: verifiedEmployerUser.id },
        create: {
          userId: verifiedEmployerUser.id,
          employerType: 'SMALL_BUSINESS',
          businessName: 'Northstar Local Services',
          contactPersonName: verifiedEmployerUser.name,
          businessDescription: 'A local retail and logistics team hiring across the Ludhiana area.',
          businessPhone: '+91 98765 43210',
          websiteUrl: 'https://example.com/northstar-local',
          locationId: city.id,
          addressLine: '14 Model Town Market Road',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          verificationStatus: 'VERIFIED',
          verificationLevel: 'BUSINESS',
          verificationSubmittedAt: dateDaysAgo(20),
          verifiedAt: dateDaysAgo(15),
          verifiedById: admin.id,
          verificationNote: 'Demo verified employer account.',
          completedAt: dateDaysAgo(20),
          showPhone: true,
        },
        update: {
          employerType: 'SMALL_BUSINESS',
          businessName: 'Northstar Local Services',
          contactPersonName: verifiedEmployerUser.name,
          businessDescription: 'A local retail and logistics team hiring across the Ludhiana area.',
          businessPhone: '+91 98765 43210',
          websiteUrl: 'https://example.com/northstar-local',
          locationId: city.id,
          addressLine: '14 Model Town Market Road',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          verificationStatus: 'VERIFIED',
          verificationLevel: 'BUSINESS',
          verificationSubmittedAt: dateDaysAgo(20),
          verifiedAt: dateDaysAgo(15),
          verifiedById: admin.id,
          verificationNote: 'Demo verified employer account.',
          rejectionReason: null,
          nextReviewAt: null,
          completedAt: dateDaysAgo(20),
          showPhone: true,
        },
      });
      const reviewEmployer = await tx.employerProfile.upsert({
        where: { userId: reviewEmployerUser.id },
        create: {
          userId: reviewEmployerUser.id,
          employerType: 'RESTAURANT',
          businessName: 'Demo Spice House',
          contactPersonName: reviewEmployerUser.name,
          businessDescription: 'A neighborhood restaurant seeking final account verification.',
          businessPhone: '+91 98765 43211',
          locationId: city.id,
          addressLine: '7 Sarabha Nagar',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141001',
          verificationStatus: 'NEEDS_MORE_INFO',
          verificationLevel: 'BASIC',
          verificationSubmittedAt: dateDaysAgo(2),
          rejectionReason: null,
          verificationNote: 'Additional business address evidence is needed.',
          nextReviewAt: dateDaysFromNow(5),
          completedAt: dateDaysAgo(3),
        },
        update: {
          employerType: 'RESTAURANT',
          businessName: 'Demo Spice House',
          contactPersonName: reviewEmployerUser.name,
          businessDescription: 'A neighborhood restaurant seeking final account verification.',
          businessPhone: '+91 98765 43211',
          locationId: city.id,
          addressLine: '7 Sarabha Nagar',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141001',
          verificationStatus: 'NEEDS_MORE_INFO',
          verificationLevel: 'BASIC',
          verificationSubmittedAt: dateDaysAgo(2),
          rejectionReason: null,
          verificationNote: 'Additional business address evidence is needed.',
          nextReviewAt: dateDaysFromNow(5),
          completedAt: dateDaysAgo(3),
          verifiedAt: null,
          verifiedById: null,
        },
      });
      const seeker = await tx.seekerProfile.upsert({
        where: { userId: seekerUser.id },
        create: {
          userId: seekerUser.id,
          fullName: seekerUser.name,
          headline: 'Warehouse and delivery associate',
          bio: 'Reliable local worker with experience in inventory, customer service, and last-mile delivery.',
          locationId: city.id,
          stateName: 'Punjab',
          cityName: 'Ludhiana',
          addressText: 'Model Town, Ludhiana',
          experienceLevel: 'ONE_TO_THREE_YEARS',
          experienceSummary: 'Three years supporting local retail, warehouse, and delivery teams.',
          educationSummary: 'Senior Secondary Certificate',
          expectedSalaryMin: 18000,
          expectedSalaryMax: 26000,
          salaryPeriod: 'MONTH',
          preferredEmploymentTypes: ['FULL_TIME', 'PART_TIME'],
          isAvailable: true,
          availabilityNote: 'Available to start within two weeks.',
          completedAt: dateDaysAgo(8),
          showPhone: true,
        },
        update: {
          fullName: seekerUser.name,
          headline: 'Warehouse and delivery associate',
          bio: 'Reliable local worker with experience in inventory, customer service, and last-mile delivery.',
          locationId: city.id,
          stateName: 'Punjab',
          cityName: 'Ludhiana',
          addressText: 'Model Town, Ludhiana',
          experienceLevel: 'ONE_TO_THREE_YEARS',
          experienceSummary: 'Three years supporting local retail, warehouse, and delivery teams.',
          educationSummary: 'Senior Secondary Certificate',
          expectedSalaryMin: 18000,
          expectedSalaryMax: 26000,
          salaryPeriod: 'MONTH',
          preferredEmploymentTypes: ['FULL_TIME', 'PART_TIME'],
          isAvailable: true,
          availabilityNote: 'Available to start within two weeks.',
          completedAt: dateDaysAgo(8),
          showPhone: true,
        },
      });
      const secondSeeker = await tx.seekerProfile.upsert({
        where: { userId: secondSeekerUser.id },
        create: {
          userId: secondSeekerUser.id,
          fullName: secondSeekerUser.name,
          headline: 'Retail sales assistant',
          bio: 'Friendly customer-first retail worker with point-of-sale and stock-management experience.',
          locationId: city.id,
          stateName: 'Punjab',
          cityName: 'Ludhiana',
          experienceLevel: 'ENTRY_LEVEL',
          experienceSummary: 'One year supporting a neighborhood shop.',
          educationSummary: 'Higher Secondary Certificate',
          expectedSalaryMin: 15000,
          expectedSalaryMax: 22000,
          salaryPeriod: 'MONTH',
          preferredEmploymentTypes: ['FULL_TIME', 'PART_TIME'],
          isAvailable: true,
          completedAt: dateDaysAgo(3),
        },
        update: {
          fullName: secondSeekerUser.name,
          headline: 'Retail sales assistant',
          bio: 'Friendly customer-first retail worker with point-of-sale and stock-management experience.',
          locationId: city.id,
          stateName: 'Punjab',
          cityName: 'Ludhiana',
          experienceLevel: 'ENTRY_LEVEL',
          experienceSummary: 'One year supporting a neighborhood shop.',
          educationSummary: 'Higher Secondary Certificate',
          expectedSalaryMin: 15000,
          expectedSalaryMax: 22000,
          salaryPeriod: 'MONTH',
          preferredEmploymentTypes: ['FULL_TIME', 'PART_TIME'],
          isAvailable: true,
          completedAt: dateDaysAgo(3),
        },
      });

      const seekerSkillSlugs = [
        'warehouse-operations',
        'order-picking',
        'customer-service',
        'last-mile-delivery',
        'stock-management',
      ];
      const secondSeekerSkillSlugs = [
        'retail-sales',
        'point-of-sale',
        'cash-handling',
        'customer-service',
      ];
      for (const [profile, skillSlugs] of [
        [seeker, seekerSkillSlugs],
        [secondSeeker, secondSeekerSkillSlugs],
      ]) {
        for (const [index, slug] of skillSlugs.entries()) {
          const skill = await requireActiveSkill(tx, slug);
          await tx.seekerSkill.upsert({
            where: { seekerProfileId_skillId: { seekerProfileId: profile.id, skillId: skill.id } },
            create: { seekerProfileId: profile.id, skillId: skill.id, experienceYears: index + 1 },
            update: { experienceYears: index + 1 },
          });
        }
      }

      const jobs = await Promise.all([
        upsertJob(tx, employer.id, warehouse.id, city.id, {
          slug: 'demo-warehouse-associate',
          title: 'Warehouse Associate',
          description:
            'Receive, organize, and prepare local retail stock for delivery. Training and safety equipment are provided.',
          responsibilities:
            'Check incoming stock, pick orders, maintain clean aisles, and coordinate dispatch.',
          employmentType: 'FULL_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'ENTRY_LEVEL',
          salaryMin: 19000,
          salaryMax: 26000,
          salaryPeriod: 'MONTH',
          openings: 2,
          addressLine: '14 Model Town Market Road',
          localityName: 'Model Town',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          workingHours: '9:00 AM to 6:00 PM',
          shiftDetails: 'Day shift, six days per week',
          isUrgent: true,
          status: 'PUBLISHED',
          skillSlugs: ['warehouse-operations', 'order-picking', 'stock-management'],
        }),
        upsertJob(tx, employer.id, delivery.id, city.id, {
          slug: 'demo-delivery-driver',
          title: 'Local Delivery Driver',
          description: 'Deliver groceries and household supplies to customers around Ludhiana.',
          responsibilities:
            'Plan routes, handle packages with care, and provide courteous customer service.',
          employmentType: 'FULL_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'ONE_TO_THREE_YEARS',
          salaryMin: 20000,
          salaryMax: 30000,
          salaryPeriod: 'MONTH',
          openings: 1,
          addressLine: '14 Model Town Market Road',
          localityName: 'Model Town',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          workingHours: 'Rotating daytime routes',
          shiftDetails: 'Weekly roster shared in advance',
          status: 'PUBLISHED',
          skillSlugs: ['light-vehicle-driving', 'route-navigation', 'last-mile-delivery'],
        }),
        upsertJob(tx, employer.id, retail.id, city.id, {
          slug: 'demo-retail-assistant-paused',
          title: 'Retail Sales Assistant',
          description:
            'Help customers find products, operate the point-of-sale system, and replenish shelves.',
          responsibilities: 'Assist shoppers, process sales, and record stock movements.',
          employmentType: 'PART_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'ENTRY_LEVEL',
          salaryMin: 120,
          salaryMax: 160,
          salaryPeriod: 'DAY',
          openings: 1,
          addressLine: '14 Model Town Market Road',
          localityName: 'Model Town',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          workingHours: '4 hours per day',
          shiftDetails: 'Afternoon shift',
          status: 'PAUSED',
          skillSlugs: ['retail-sales', 'point-of-sale', 'customer-service'],
        }),
        upsertJob(tx, employer.id, hospitality.id, city.id, {
          slug: 'demo-kitchen-helper-pending',
          title: 'Cafe Kitchen Helper',
          description: 'Support food preparation and keep the kitchen clean and organized.',
          responsibilities:
            'Prepare ingredients, follow food-safety guidance, and clean work areas.',
          employmentType: 'FULL_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'NO_EXPERIENCE',
          salaryMin: 16000,
          salaryMax: 21000,
          salaryPeriod: 'MONTH',
          openings: 1,
          addressLine: '14 Model Town Market Road',
          localityName: 'Model Town',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          workingHours: '10:00 AM to 7:00 PM',
          shiftDetails: 'Weekly day off',
          status: 'PENDING_REVIEW',
          skillSlugs: ['food-preparation', 'food-safety', 'cleaning'],
        }),
        upsertJob(tx, employer.id, retail.id, city.id, {
          slug: 'demo-retail-clerk-rejected',
          title: 'Retail Clerk Demo (Rejected)',
          description: 'A demo listing showing the employer rejected-job state.',
          responsibilities: 'Support the shop floor and assist customers.',
          employmentType: 'TEMPORARY',
          workMode: 'ON_SITE',
          experienceLevel: 'ENTRY_LEVEL',
          salaryMin: 14000,
          salaryMax: 18000,
          salaryPeriod: 'MONTH',
          openings: 1,
          addressLine: '14 Model Town Market Road',
          localityName: 'Model Town',
          cityName: 'Ludhiana',
          districtName: 'Ludhiana',
          stateName: 'Punjab',
          postalCode: '141002',
          workingHours: 'Flexible shifts',
          shiftDetails: 'Demo listing for moderation history',
          status: 'REJECTED',
          moderationNote: 'Please clarify the listed working hours before resubmitting.',
          moderatedById: admin.id,
          moderatedAt: dateDaysAgo(4),
          skillSlugs: ['retail-sales', 'customer-service'],
        }),
        upsertJob(tx, employer.id, retail.id, city.id, {
          slug: 'demo-customer-service-assistant',
          title: 'Customer Service Assistant',
          description: 'Help customers with orders and questions at a local shop.',
          responsibilities: 'Assist customers and maintain accurate order records.',
          employmentType: 'PART_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'ENTRY_LEVEL',
          salaryMin: 15000,
          salaryMax: 19000,
          salaryPeriod: 'MONTH',
          openings: 2,
          cityName: 'Ludhiana',
          stateName: 'Punjab',
          status: 'PUBLISHED',
          skillSlugs: ['customer-service', 'retail-sales'],
        }),
        upsertJob(tx, employer.id, hospitality.id, city.id, {
          slug: 'demo-food-preparation-assistant',
          title: 'Food Preparation Assistant',
          description: 'Prepare ingredients and support a local food service team.',
          employmentType: 'FULL_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'NO_EXPERIENCE',
          salaryMin: 16000,
          salaryMax: 22000,
          salaryPeriod: 'MONTH',
          openings: 1,
          cityName: 'Ludhiana',
          stateName: 'Punjab',
          status: 'PUBLISHED',
          skillSlugs: ['food-preparation', 'food-safety'],
        }),
        upsertJob(tx, employer.id, warehouse.id, city.id, {
          slug: 'demo-warehouse-assistant-expired',
          title: 'Warehouse Assistant (Expired Demo)',
          description: 'An expired demo vacancy for testing renewal and lifecycle actions.',
          employmentType: 'FULL_TIME',
          workMode: 'ON_SITE',
          experienceLevel: 'ENTRY_LEVEL',
          openings: 1,
          cityName: 'Ludhiana',
          stateName: 'Punjab',
          status: 'EXPIRED',
          skillSlugs: ['warehouse-operations'],
        }),
      ]);
      const [warehouseJob, deliveryJob, pausedJob, pendingJob, rejectedJob] = jobs;
      const applications = await Promise.all([
        seedApplication(
          tx,
          {
            jobId: warehouseJob.id,
            seekerProfileId: seeker.id,
            status: 'SHORTLISTED',
            coverMessage:
              'I have hands-on stock handling and order-picking experience and can start within two weeks.',
            employerId: verifiedEmployerUser.id,
            seekerId: seekerUser.id,
          },
          dateDaysAgo(5),
        ),
        seedApplication(
          tx,
          {
            jobId: deliveryJob.id,
            seekerProfileId: seeker.id,
            status: 'REVIEWING',
            coverMessage: 'I know the local routes and have a valid light-vehicle licence.',
            employerId: verifiedEmployerUser.id,
            seekerId: seekerUser.id,
          },
          dateDaysAgo(5),
        ),
        seedApplication(
          tx,
          {
            jobId: warehouseJob.id,
            seekerProfileId: secondSeeker.id,
            status: 'APPLIED',
            coverMessage:
              'I am available for full-time work and eager to learn warehouse operations.',
            employerId: verifiedEmployerUser.id,
            seekerId: secondSeekerUser.id,
          },
          dateDaysAgo(5),
        ),
      ]);

      await tx.savedJob.upsert({
        where: { seekerProfileId_jobId: { seekerProfileId: seeker.id, jobId: deliveryJob.id } },
        create: { seekerProfileId: seeker.id, jobId: deliveryJob.id },
        update: {},
      });
      for (const [user, type, title, body, resourceType, resourceId, data] of [
        [
          seekerUser,
          'APPLICATION_STATUS_CHANGED',
          'Application shortlisted',
          'Northstar Local Services shortlisted your warehouse application.',
          'JOB_APPLICATION',
          applications[0].id,
          { status: 'SHORTLISTED', jobTitle: warehouseJob.title },
        ],
        [
          seekerUser,
          'APPLICATION_STATUS_CHANGED',
          'Application under review',
          'Your delivery driver application is being reviewed.',
          'JOB_APPLICATION',
          applications[1].id,
          { status: 'REVIEWING', jobTitle: deliveryJob.title },
        ],
        [
          verifiedEmployerUser,
          'NEW_APPLICATION_RECEIVED',
          'New job application',
          'A job seeker applied for Warehouse Associate.',
          'JOB_APPLICATION',
          applications[2].id,
          { status: 'APPLIED', jobId: warehouseJob.id, jobTitle: warehouseJob.title },
        ],
        [
          admin,
          'SYSTEM',
          'Demo review queue',
          'A demo job is waiting for moderation.',
          'DEMO',
          pendingJob.id,
          {},
        ],
        [
          reviewEmployerUser,
          'EMPLOYER_VERIFICATION_NEEDS_INFO',
          'More employer information requested',
          'Demo Spice House needs to provide clearer address evidence.',
          'EMPLOYER_VERIFICATION',
          reviewEmployer.id,
          { reason: 'Please provide a clearer business address proof.' },
        ],
      ]) {
        const existing = await tx.notification.findFirst({
          where: { userId: user.id, type, resourceId },
        });
        if (existing) {
          await tx.notification.update({
            where: { id: existing.id },
            data: { title, body, resourceType, data },
          });
        } else {
          await tx.notification.create({
            data: { userId: user.id, type, title, body, resourceType, resourceId, data },
          });
        }
      }

      const reportInputs = [
        {
          reporterId: seekerUser.id,
          targetJobId: pausedJob.id,
          reason: 'MISLEADING_INFORMATION',
          description: 'Demo open report: the listed shift hours need clarification.',
          status: 'OPEN',
        },
        {
          reporterId: secondSeekerUser.id,
          targetJobId: rejectedJob.id,
          reason: 'FAKE_JOB',
          description: 'Demo resolved report for the admin report-review screen.',
          status: 'ACTION_TAKEN',
          reviewedById: admin.id,
          reviewNote: 'Reviewed as part of the demo moderation flow.',
          reviewedAt: dateDaysAgo(1),
        },
      ];
      for (const reportData of reportInputs) {
        const existing = await tx.report.findFirst({
          where: {
            reporterId: reportData.reporterId,
            targetJobId: reportData.targetJobId,
            reason: reportData.reason,
          },
        });
        if (existing) await tx.report.update({ where: { id: existing.id }, data: reportData });
        else await tx.report.create({ data: reportData });
      }

      return {
        users: Object.values(users).map(({ id, email, name, primaryRole }) => ({
          id,
          email,
          name,
          primaryRole,
        })),
        profiles: 4,
        jobs: jobs.length,
        applications: applications.length,
        reports: reportInputs.length,
      };
    },
    { timeout: 120_000 },
  );

  console.log('Seeded demo data:');
  for (const user of seeded.users)
    console.log(`- ${user.primaryRole}: ${user.name} <${user.email}>`);
  console.log(
    `- ${seeded.profiles} profiles, ${seeded.jobs} jobs, ${seeded.applications} applications, ${seeded.reports} reports`,
  );
  console.log(
    'The review-stage employer and second seeker use plus-address email aliases and the password of their corresponding base account.',
  );
} catch (error) {
  console.error('Demo data seeding failed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
