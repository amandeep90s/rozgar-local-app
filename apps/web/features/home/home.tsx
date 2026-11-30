import { listPublicJobs } from '@/features/jobs/public-jobs-api';
import type { PublicJobListResponse } from '@repo/contracts';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronDown,
  FilePlus2,
  Languages,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

const WORK_TYPES = [
  'FULL_TIME',
  'PART_TIME',
  'DAILY_WAGE',
  'CONTRACT',
  'APPRENTICESHIP',
  'INTERNSHIP',
] as const;

const PUNJAB_CITIES = [
  'Pathankot',
  'Ludhiana',
  'Amritsar',
  'Jalandhar',
  'Patiala',
  'Mohali',
  'Bathinda',
] as const;

type FeatureItem = {
  icon: LucideIcon;
  title: string;
  description: string;
};

async function fetchLatestJobs(): Promise<PublicJobListResponse['items']> {
  try {
    const result = await listPublicJobs({ page: 1, pageSize: 6, sort: 'NEWEST' });
    return result.items;
  } catch {
    return [];
  }
}

export default async function Home() {
  const t = await getTranslations('Home');
  const auth = await getTranslations('Auth');
  const jobsSearchT = await getTranslations('PublicJobs.search');
  const jobsDetailT = await getTranslations('PublicJobs.detail');
  const latestJobs = await fetchLatestJobs();

  const steps = [
    { icon: Search, title: t('discoverTitle'), description: t('discoverDescription') },
    { icon: UserRound, title: t('profileTitle'), description: t('profileDescription') },
    { icon: BriefcaseBusiness, title: t('applyTitle'), description: t('applyDescription') },
  ];
  const seekerFeatures: FeatureItem[] = [
    {
      icon: SlidersHorizontal,
      title: t('seekerFilterTitle'),
      description: t('seekerFilterDescription'),
    },
    { icon: Bookmark, title: t('seekerSaveTitle'), description: t('seekerSaveDescription') },
    { icon: Lock, title: t('seekerPrivacyTitle'), description: t('seekerPrivacyDescription') },
    { icon: Bell, title: t('seekerTrackTitle'), description: t('seekerTrackDescription') },
  ];
  const employerFeatures: FeatureItem[] = [
    {
      icon: BadgeCheck,
      title: t('employerVerifyTitle'),
      description: t('employerVerifyDescription'),
    },
    { icon: FilePlus2, title: t('employerPostTitle'), description: t('employerPostDescription') },
    { icon: Users, title: t('employerManageTitle'), description: t('employerManageDescription') },
    {
      icon: Languages,
      title: t('employerSafetyTitle'),
      description: t('employerSafetyDescription'),
    },
  ];
  const trustPillars: FeatureItem[] = [
    {
      icon: ShieldCheck,
      title: t('trustVerifyTitle'),
      description: t('trustVerifyDescription'),
    },
    { icon: Lock, title: t('trustPrivacyTitle'), description: t('trustPrivacyDescription') },
    {
      icon: Languages,
      title: t('trustLanguageTitle'),
      description: t('trustLanguageDescription'),
    },
  ];
  const faqs = [
    { question: t('faq1Question'), answer: t('faq1Answer') },
    { question: t('faq2Question'), answer: t('faq2Answer') },
    { question: t('faq3Question'), answer: t('faq3Answer') },
    { question: t('faq4Question'), answer: t('faq4Answer') },
  ];

  return (
    <main className="flex flex-1 flex-col text-auth-foreground">
      <section className="relative isolate overflow-hidden bg-auth-canvas">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_18%,color-mix(in_oklab,var(--auth-primary)_14%,transparent),transparent_34%),radial-gradient(ellipse_at_8%_76%,color-mix(in_oklab,var(--auth-primary)_8%,transparent),transparent_38%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 [background-image:linear-gradient(to_right,var(--auth-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--auth-border)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_75%)] [background-size:52px_52px] opacity-[0.18]"
        />

        <div className="container mx-auto grid w-full gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:px-8 lg:py-24 xl:py-28">
          <div className="relative z-10 max-w-2xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-auth-border bg-auth-surface/90 px-4 py-2 text-sm font-medium text-auth-primary shadow-sm shadow-auth-foreground/5 backdrop-blur">
              <Sparkles className="size-4" aria-hidden="true" />
              {t('eyebrow')}
            </p>
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-6xl xl:text-7xl">
              {t('title')}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-auth-muted sm:text-lg sm:leading-8">
              {t('intro')}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-auth-primary px-6 py-3 text-sm font-semibold text-auth-primary-foreground shadow-lg shadow-auth-primary/20 transition duration-200 hover:-translate-y-0.5 hover:bg-auth-primary-hover hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
              >
                {auth('createAccount')}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-auth-foreground transition hover:bg-auth-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
              >
                {t('explore')}
                <ArrowDown className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-auth-muted">
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-auth-primary" aria-hidden="true" />
                {t('forJobSeekers')}
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-auth-primary" aria-hidden="true" />
                {t('forEmployers')}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-auth-primary" aria-hidden="true" />
                Punjab
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:mr-0">
            <div
              aria-hidden="true"
              className="absolute -inset-4 rotate-2 rounded-[2.5rem] bg-auth-primary/10 sm:-inset-6 sm:rotate-3"
            />
            <div className="relative overflow-hidden rounded-[2rem] border border-auth-border bg-auth-surface p-5 shadow-2xl shadow-auth-foreground/10 sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 -right-20 size-64 rounded-full bg-auth-primary/10 blur-3xl"
              />
              <div className="relative flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-auth-primary text-auth-primary-foreground shadow-md shadow-auth-primary/20">
                    <BriefcaseBusiness className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-auth-primary uppercase">
                      RozgarLocal
                    </p>
                    <h2
                      id="home-search-heading"
                      className="mt-1 text-lg font-semibold tracking-tight sm:text-xl"
                    >
                      {t('searchTitle')}
                    </h2>
                  </div>
                </div>
              </div>

              <div className="relative mt-6 overflow-hidden rounded-2xl bg-[#163c2b] p-5 text-white sm:p-6">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 [background-image:radial-gradient(circle_at_82%_30%,rgba(124,210,163,.35),transparent_34%),linear-gradient(135deg,transparent_44%,rgba(255,255,255,.08)_45%,transparent_46%)] opacity-60"
                />
                <div className="relative flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-emerald-100/80">{t('eyebrow')}</p>
                    <p className="mt-2 max-w-xs text-xl leading-snug font-semibold tracking-tight sm:text-2xl">
                      {t('discoverDescription')}
                    </p>
                  </div>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-100 ring-1 ring-white/10">
                    <MapPin className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="relative mt-6 flex items-center gap-2 text-xs font-medium text-emerald-100/80">
                  <span className="h-px flex-1 bg-white/20" />
                  Punjab
                  <span className="h-px flex-1 bg-white/20" />
                </div>
              </div>

              <search className="mt-5 rounded-2xl border border-auth-border bg-auth-canvas/75 p-4 sm:p-5">
                <form
                  action="/jobs"
                  method="get"
                  aria-labelledby="home-search-heading"
                  className="grid gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm leading-6 text-auth-muted">{t('searchPreview')}</p>
                    <span className="shrink-0 rounded-full bg-auth-primary/10 px-2.5 py-1 text-xs font-semibold text-auth-primary">
                      {t('forJobSeekers')}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <label
                        htmlFor="home-job-keyword"
                        className="text-xs font-semibold text-auth-muted"
                      >
                        {t('keyword')}
                      </label>
                      <div className="relative flex items-center">
                        <Search
                          className="pointer-events-none absolute left-3.5 size-4 text-auth-primary"
                          aria-hidden="true"
                        />
                        <input
                          id="home-job-keyword"
                          name="keyword"
                          type="search"
                          placeholder={t('keywordPlaceholder')}
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="next"
                          className="min-h-11 w-full rounded-xl border border-auth-border bg-auth-surface pr-3 pl-10 text-sm text-auth-foreground placeholder:text-auth-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                        />
                      </div>
                    </div>
                    <div className="grid gap-1.5">
                      <label
                        htmlFor="home-job-city"
                        className="text-xs font-semibold text-auth-muted"
                      >
                        {t('location')}
                      </label>
                      <div className="relative flex items-center">
                        <MapPin
                          className="pointer-events-none absolute left-3.5 size-4 text-auth-primary"
                          aria-hidden="true"
                        />
                        <input
                          id="home-job-city"
                          name="cityName"
                          type="text"
                          placeholder={t('locationPlaceholder')}
                          autoComplete="address-level2"
                          enterKeyHint="search"
                          className="min-h-11 w-full rounded-xl border border-auth-border bg-auth-surface pr-3 pl-10 text-sm text-auth-foreground placeholder:text-auth-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="group inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-auth-primary px-4 py-3 text-sm font-semibold text-auth-primary-foreground shadow-sm transition hover:bg-auth-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                  >
                    <span>{t('searchJobs')}</span>
                    <ArrowUpRight
                      className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </form>
              </search>

              <div className="mt-5 flex items-center justify-between gap-4 border-t border-auth-border pt-4 text-xs text-auth-muted">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-auth-primary" aria-hidden="true" />
                  {t('forEmployers')}
                </span>
                <Link
                  href="/jobs"
                  className="font-semibold text-auth-primary transition hover:text-auth-primary-hover"
                >
                  {t('searchJobs')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="explore-jobs" className="relative bg-auth-surface">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
                {t('exploreJobsEyebrow')}
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('exploreJobsTitle')}
              </h2>
            </div>
            <p className="max-w-xl text-base leading-7 text-auth-muted">{t('exploreJobsIntro')}</p>
          </div>

          <div className="mt-10">
            <h3 className="text-xs font-semibold tracking-[0.14em] text-auth-muted uppercase">
              {t('workTypesLabel')}
            </h3>
            <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {WORK_TYPES.map((type) => (
                <li key={type}>
                  <Link
                    href={`/jobs?employmentType=${type}`}
                    className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-auth-border bg-auth-canvas p-4 transition duration-200 hover:-translate-y-0.5 hover:border-auth-primary/40 hover:bg-auth-surface hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-auth-surface text-auth-primary shadow-sm ring-1 ring-auth-border/70 transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground">
                        <BriefcaseBusiness className="size-4" aria-hidden="true" />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-auth-muted/70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-auth-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-sm font-semibold tracking-tight text-auth-foreground">
                      {jobsSearchT(`employmentTypes.${type}`)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-auth-border bg-auth-canvas/75 px-5 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
            <h3 className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold tracking-[0.14em] text-auth-muted uppercase">
              <MapPin className="size-4 text-auth-primary" aria-hidden="true" />
              {t('citiesLabel')}
            </h3>
            <ul role="list" className="flex flex-wrap items-center gap-x-2 gap-y-2">
              {PUNJAB_CITIES.map((city) => (
                <li key={city}>
                  <Link
                    href={`/jobs?cityName=${encodeURIComponent(city)}`}
                    className="inline-flex min-h-9 items-center rounded-full px-3.5 py-1.5 text-sm font-medium text-auth-foreground transition hover:bg-auth-surface hover:text-auth-primary hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="latest-jobs" className="relative bg-auth-canvas">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
                {t('latestJobsEyebrow')}
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('latestJobsTitle')}
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-auth-muted">
                {t('latestJobsIntro')}
              </p>
            </div>
            <Link
              href="/jobs"
              className="group inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border border-auth-border bg-auth-surface px-5 py-2.5 text-sm font-semibold text-auth-foreground shadow-sm transition hover:border-auth-primary/40 hover:text-auth-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary sm:self-end"
            >
              {t('viewAllJobs')}
              <ArrowRight
                className="size-4 text-auth-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="mt-10 overflow-hidden rounded-[2rem] border border-auth-border bg-auth-surface shadow-sm">
            {latestJobs.length === 0 ? (
              <div className="flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-10">
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-auth-primary/10 text-auth-primary">
                    <BriefcaseBusiness className="size-5" aria-hidden="true" />
                  </span>
                  <p className="max-w-xl text-base leading-7 text-auth-muted">
                    {t('latestJobsFallback')}
                  </p>
                </div>
                <Link
                  href="/jobs"
                  className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-auth-primary px-6 py-3 text-sm font-semibold text-auth-primary-foreground shadow-sm transition hover:bg-auth-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                >
                  {t('searchJobs')}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : (
              <ul role="list" className="divide-y divide-auth-border">
                {latestJobs.map((job) => {
                  const salary = job.isSalaryNegotiable
                    ? jobsDetailT('negotiable')
                    : job.salaryMin || job.salaryMax
                      ? `${job.salaryMin ?? '—'} – ${job.salaryMax ?? '—'} ${jobsDetailT(`salaryPeriods.${job.salaryPeriod}`)}`
                      : jobsDetailT('notDisclosed');
                  const location =
                    [job.cityName, job.stateName].filter(Boolean).join(', ') ||
                    jobsSearchT('locationUnspecified');

                  return (
                    <li
                      key={job.id}
                      className="group flex flex-col gap-4 p-5 transition hover:bg-auth-canvas/60 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-auth-canvas text-auth-primary ring-1 ring-auth-border/70 transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground">
                          <Building2 className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold tracking-tight text-auth-foreground sm:text-lg">
                              <Link
                                href={`/jobs/${job.id}`}
                                className="transition hover:text-auth-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                              >
                                {job.title}
                              </Link>
                            </h3>
                            {job.isUrgent && (
                              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                                {jobsSearchT('urgent')}
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-auth-muted">
                            <span className="inline-flex items-center gap-1.5 font-medium text-auth-foreground/85">
                              {job.employer.businessName ?? jobsSearchT('verifiedEmployer')}
                              {job.employer.verificationStatus === 'VERIFIED' && (
                                <BadgeCheck
                                  className="size-3.5 text-auth-primary"
                                  aria-label={jobsSearchT('verifiedEmployer')}
                                />
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5 text-auth-primary" aria-hidden="true" />
                              {location}
                            </span>
                            <span className="rounded-full bg-auth-canvas px-2.5 py-0.5 text-xs font-medium text-auth-muted ring-1 ring-auth-border/60">
                              {jobsSearchT(`employmentTypes.${job.employmentType}`)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 border-t border-auth-border/70 pt-3 lg:shrink-0 lg:border-t-0 lg:pt-0">
                        <span className="text-sm font-semibold text-auth-foreground tabular-nums">
                          {salary}
                        </span>
                        <Link
                          href={`/jobs/${job.id}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-auth-border bg-auth-canvas px-4 py-2 text-sm font-semibold text-auth-foreground transition group-hover:border-auth-primary/40 group-hover:bg-auth-primary group-hover:text-auth-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                        >
                          {jobsSearchT('viewDetails')}
                          <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="relative bg-auth-surface">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
              <span className="h-px w-6 bg-auth-primary" aria-hidden="true" />
              {t('forJobSeekers')}
              <span className="h-px w-6 bg-auth-primary" aria-hidden="true" />
            </p>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
              {t('howItWorks')}
            </h2>
            <p className="mt-4 text-base leading-7 text-auth-muted sm:text-lg sm:leading-8">
              {t('journeyIntro')}
            </p>
          </div>

          <ol role="list" className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-7 right-[16%] left-[16%] hidden h-px border-t border-dashed border-auth-border md:block"
            />
            {steps.map(({ icon: Icon, title, description }, index) => (
              <li
                key={title}
                className="relative flex flex-col items-start md:items-center md:text-center"
              >
                <div className="relative z-10 flex items-center gap-3 md:flex-col">
                  <span className="flex size-14 items-center justify-center rounded-full border border-auth-border bg-auth-canvas text-auth-primary shadow-sm ring-4 ring-auth-surface">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-auth-primary/10 px-3 py-0.5 font-mono text-xs font-semibold tracking-widest text-auth-primary tabular-nums">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-auth-muted">{description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="seeker-features" className="relative bg-auth-canvas">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-[2rem] bg-[#163c2b] p-7 text-white shadow-xl shadow-[#163c2b]/15 sm:p-9 lg:col-span-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_85%_18%,rgba(124,210,163,.34),transparent_42%),linear-gradient(140deg,transparent_50%,rgba(255,255,255,.06))]"
              />
              <div>
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
                  <span className="h-px w-6 bg-emerald-200" aria-hidden="true" />
                  {t('forJobSeekers')}
                </p>
                <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-[-0.03em] sm:text-4xl">
                  {t('seekerFeaturesTitle')}
                </h2>
                <p className="mt-4 text-base leading-7 text-white/80">{t('seekerFeaturesIntro')}</p>
              </div>

              <div className="mt-8 space-y-5">
                <div className="flex flex-wrap gap-2 text-xs font-medium text-emerald-100">
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                    {t('seekerFilterTitle')}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                    {t('seekerPrivacyTitle')}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                    {t('seekerTrackTitle')}
                  </span>
                </div>
                <Link
                  href="/jobs"
                  className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#163c2b] transition hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {t('searchJobs')}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <ul role="list" className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {seekerFeatures.map(({ icon: Icon, title, description }) => (
                <li
                  key={title}
                  className="group flex flex-col justify-between rounded-3xl border border-auth-border bg-auth-surface p-6 transition duration-200 hover:border-auth-primary/40 hover:shadow-lg hover:shadow-auth-foreground/5 sm:p-7"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-auth-primary/10 text-auth-primary transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold tracking-tight sm:text-lg">{title}</h3>
                      <p className="mt-2 text-sm leading-6 text-auth-muted">{description}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="employer-features" className="relative bg-auth-surface">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
                {t('forEmployers')}
              </p>
              <h2 className="mt-4 max-w-md text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('employerFeaturesTitle')}
              </h2>
              <p className="mt-4 max-w-md text-base leading-7 text-auth-muted sm:text-lg sm:leading-8">
                {t('employerFeaturesIntro')}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-auth-primary px-6 py-3 text-sm font-semibold text-auth-primary-foreground shadow-lg shadow-auth-primary/20 transition hover:-translate-y-0.5 hover:bg-auth-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
                >
                  {auth('createAccount')}
                  <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <ul
              role="list"
              className="divide-y divide-auth-border overflow-hidden rounded-3xl border border-auth-border bg-auth-canvas lg:col-span-7"
            >
              {employerFeatures.map(({ icon: Icon, title, description }, index) => (
                <li
                  key={title}
                  className="group flex items-start gap-4 p-5 transition hover:bg-auth-surface/70 sm:gap-5 sm:p-6"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-auth-surface text-auth-primary shadow-sm ring-1 ring-auth-border/70 transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold tracking-tight sm:text-lg">{title}</h3>
                      <span className="font-mono text-xs font-semibold text-auth-muted/60 tabular-nums">
                        0{index + 1}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-6 text-auth-muted">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="trust-safety" className="relative bg-auth-canvas">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="overflow-hidden rounded-[2rem] border border-auth-border bg-auth-surface shadow-sm">
            <div className="border-b border-auth-border px-6 py-8 sm:px-10 sm:py-10">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                    <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
                    {t('trustEyebrow')}
                  </p>
                  <h2 className="mt-3 text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
                    {t('trustTitle')}
                  </h2>
                </div>
                <p className="max-w-xl text-base leading-7 text-auth-muted">{t('trustIntro')}</p>
              </div>
            </div>

            <ul
              role="list"
              className="grid divide-y divide-auth-border md:grid-cols-3 md:divide-x md:divide-y-0"
            >
              {trustPillars.map(({ icon: Icon, title, description }) => (
                <li key={title} className="p-6 sm:p-8">
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-auth-primary/10 text-auth-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-auth-muted">{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading" className="relative bg-auth-surface">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
                {t('faqEyebrow')}
              </p>
              <h2
                id="faq-heading"
                className="mt-4 max-w-lg text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl"
              >
                {t('faqTitle')}
              </h2>
              <p className="mt-4 max-w-md text-base leading-7 text-auth-muted">{t('faqIntro')}</p>
            </div>

            <div className="grid gap-3">
              {faqs.map(({ question, answer }) => (
                <details
                  key={question}
                  name="home-faq"
                  className="group rounded-2xl border border-auth-border bg-auth-canvas transition open:border-auth-primary/35 open:shadow-sm"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-semibold text-auth-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary sm:px-6 [&::-webkit-details-marker]:hidden">
                    <span>{question}</span>
                    <ChevronDown
                      className="size-5 shrink-0 text-auth-primary transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="border-t border-auth-border/70 px-5 py-4 text-sm leading-6 text-auth-muted sm:px-6">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="for-employers" className="bg-auth-canvas">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#143927] px-6 py-9 text-white shadow-xl shadow-[#143927]/15 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_50%,rgba(93,185,128,.32),transparent_35%),linear-gradient(110deg,transparent_50%,rgba(255,255,255,.06))]"
            />
            <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="flex max-w-3xl gap-5">
                <span className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-emerald-100 ring-1 ring-white/10 sm:flex">
                  <ShieldCheck className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-emerald-200">{t('forEmployers')}</p>
                  <h2 className="mt-2 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
                    {t('employerTitle')}
                  </h2>
                  <p className="mt-3 max-w-2xl leading-7 text-white/75">
                    {t('employerDescription')}
                  </p>
                </div>
              </div>
              <Link
                href="/register"
                className="group inline-flex min-h-12 shrink-0 items-center justify-center gap-3 self-start rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#143927] transition hover:-translate-y-0.5 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:self-center"
              >
                {auth('createAccount')}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
