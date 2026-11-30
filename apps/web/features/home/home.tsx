import type { LucideIcon } from 'lucide-react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bookmark,
  BriefcaseBusiness,
  Check,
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

type FeatureItem = {
  icon: LucideIcon;
  title: string;
  description: string;
};

type FeatureSectionProps = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  features: FeatureItem[];
  surface: 'canvas' | 'surface';
  cta: {
    href: string;
    label: string;
  };
};

function FeatureShowcaseSection({
  id,
  eyebrow,
  title,
  description,
  features,
  surface,
  cta,
}: FeatureSectionProps) {
  const sectionBg = surface === 'canvas' ? 'bg-auth-canvas' : 'bg-auth-surface';
  const cardBg = surface === 'canvas' ? 'bg-auth-surface' : 'bg-auth-canvas';
  const iconBg = surface === 'canvas' ? 'bg-auth-canvas' : 'bg-auth-surface';

  return (
    <section id={id} className={`relative ${sectionBg}`}>
      <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
              <span className="h-px w-8 bg-auth-primary" aria-hidden="true" />
              {eyebrow}
            </p>
            <h2 className="mt-4 max-w-lg text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
              {title}
            </h2>
          </div>
          <div className="flex flex-col gap-4 lg:items-end lg:justify-self-end">
            <p className="max-w-2xl text-base leading-7 text-auth-muted sm:text-lg sm:leading-8">
              {description}
            </p>
            <Link
              href={cta.href}
              className="group inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-auth-border bg-auth-surface px-5 py-2.5 text-sm font-semibold text-auth-foreground shadow-sm transition hover:border-auth-primary/40 hover:text-auth-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary lg:self-end"
            >
              {cta.label}
              <ArrowRight
                className="size-4 text-auth-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <ul role="list" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title: itemTitle, description: itemDescription }) => (
            <li
              key={itemTitle}
              className={`group relative flex min-h-56 flex-col overflow-hidden rounded-3xl border border-auth-border ${cardBg} p-6 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-auth-foreground/5 sm:p-7`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -bottom-10 size-36 rounded-full bg-auth-primary/5 transition duration-300 group-hover:scale-125"
              />
              <span
                className={`relative flex size-12 items-center justify-center rounded-2xl ${iconBg} text-auth-primary shadow-sm ring-1 ring-auth-border/70 transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="relative mt-8 text-lg font-semibold tracking-tight">{itemTitle}</h3>
              <p className="relative mt-2 text-sm leading-6 text-auth-muted">{itemDescription}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default async function Home() {
  const t = await getTranslations('Home');
  const auth = await getTranslations('Auth');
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
                    <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">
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

              <div className="mt-5 rounded-2xl border border-auth-border bg-auth-canvas/75 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-auth-surface text-auth-primary shadow-sm">
                    <Search className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{t('keyword')}</p>
                      <span className="rounded-full bg-auth-primary/10 px-2.5 py-1 text-xs font-semibold text-auth-primary">
                        {t('forJobSeekers')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-auth-muted">{t('searchPreview')}</p>
                  </div>
                </div>
                <Link
                  href="/jobs"
                  className="group mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-auth-border bg-auth-surface px-4 py-3 text-sm font-semibold transition hover:border-auth-primary/40 hover:shadow-md"
                >
                  <span className="flex items-center gap-2 text-auth-muted">
                    <MapPin className="size-4 text-auth-primary" aria-hidden="true" />
                    {t('locationPlaceholder')}
                  </span>
                  <ArrowUpRight
                    className="size-4 text-auth-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>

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

      <section id="how-it-works" className="relative bg-auth-surface">
        <div className="container mx-auto px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-auth-primary">
                <span className="h-px w-8 bg-auth-primary" />
                {t('forJobSeekers')}
              </p>
              <h2 className="mt-4 max-w-lg text-3xl leading-tight font-semibold tracking-[-0.035em] sm:text-4xl">
                {t('howItWorks')}
              </h2>
            </div>
            <p className="max-w-2xl text-base leading-7 text-auth-muted sm:text-lg sm:leading-8 lg:justify-self-end">
              {t('journeyIntro')}
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="group relative min-h-56 overflow-hidden rounded-3xl border border-auth-border bg-auth-canvas p-6 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-auth-foreground/5 sm:p-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -bottom-10 size-36 rounded-full bg-auth-primary/5 transition duration-300 group-hover:scale-125"
                />
                <div className="relative flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-auth-surface text-auth-primary shadow-sm ring-1 ring-auth-border/70 transition group-hover:bg-auth-primary group-hover:text-auth-primary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-sm font-semibold tracking-widest text-auth-muted/70 tabular-nums">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="relative mt-8 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="relative mt-2 text-sm leading-6 text-auth-muted">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FeatureShowcaseSection
        id="seeker-features"
        eyebrow={t('forJobSeekers')}
        title={t('seekerFeaturesTitle')}
        description={t('seekerFeaturesIntro')}
        features={seekerFeatures}
        surface="canvas"
        cta={{ href: '/jobs', label: t('searchJobs') }}
      />

      <FeatureShowcaseSection
        id="employer-features"
        eyebrow={t('forEmployers')}
        title={t('employerFeaturesTitle')}
        description={t('employerFeaturesIntro')}
        features={employerFeatures}
        surface="surface"
        cta={{ href: '/register', label: auth('createAccount') }}
      />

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
