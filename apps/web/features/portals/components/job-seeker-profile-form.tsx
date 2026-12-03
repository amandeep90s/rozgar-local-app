'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  jobSeekerProfileUpdateSchema,
  jobSeekerPhotoMimeTypes,
  MAX_JOB_SEEKER_PHOTO_BYTES,
  type JobSeekerProfileResponse,
  type JobSeekerSkillsResponse,
} from '@repo/contracts';
import { FormInput } from '@/components/form/form-input';
import { FormCombobox } from '@/components/form/form-combobox';
import { FormTextarea } from '@/components/form/form-textarea';
import { Input } from '@/components/ui/input';
import {
  completeJobSeekerProfileAction,
  saveJobSeekerProfileAction,
  uploadJobSeekerProfilePhotoAction,
  removeJobSeekerProfilePhotoAction,
} from '../portal-actions';
import {
  needsCityForStateChange,
  omitEmptyFields,
  seekerFormSchema,
  type SeekerFormValues,
} from '../profile-form-schema';
import { usePortalSubmit } from '../use-portal-submit';
import { ProfileCard } from './profile-card';
import { ProfileSubmit } from './profile-submit';
import { ProfileSkills } from './profile-skills';
import { ProfileLocationFields } from './profile-location-fields';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

export function JobSeekerProfileForm({
  profile,
  skillCatalog,
}: {
  profile: JobSeekerProfileResponse | null;
  skillCatalog: JobSeekerSkillsResponse;
}) {
  const t = useTranslations('Portal');
  const state = usePortalSubmit();
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [removePhotoOpen, setRemovePhotoOpen] = useState(false);
  const form = useForm<SeekerFormValues>({
    resolver: zodResolver(seekerFormSchema),
    defaultValues: {
      fullName: profile?.fullName ?? '',
      phone: profile?.phone ?? '',
      stateName: profile?.stateName ?? '',
      cityName: profile?.cityName ?? '',
      experienceLevel: profile?.experienceLevel ?? '',
      experienceSummary: profile?.experienceSummary ?? '',
      educationSummary: profile?.educationSummary ?? '',
      addressText: profile?.addressText ?? '',
      skillIds: profile?.skills.map((skill) => skill.id) ?? [],
    },
  });
  const options = jobSeekerProfileUpdateSchema.shape.experienceLevel.unwrap().options;

  async function save(values: SeekerFormValues, complete = false) {
    if (needsCityForStateChange(values, profile)) {
      form.setError('cityName', { message: t('selectCity') });
      return;
    }
    if (complete) {
      const required = ['fullName', 'phone', 'stateName', 'cityName', 'experienceLevel'] as const;
      const missing = required.filter((name) => !values[name]);
      missing.forEach((name) => form.setError(name, { message: t('required') }));
      if (missing.length) return;
    }
    await state.submit(async () => {
      const saved = await saveJobSeekerProfileAction({
        ...omitEmptyFields(values),
        experienceSummary: values.experienceSummary || null,
        educationSummary: values.educationSummary || null,
        addressText: values.addressText || null,
      });
      return saved.ok && complete ? completeJobSeekerProfileAction() : saved;
    });
  }

  async function uploadPhoto() {
    if (!selectedPhoto || !photoConsent) return;
    setPhotoError('');
    const body = new FormData();
    body.set('photo', selectedPhoto);
    const result = await state.submit(() => uploadJobSeekerProfilePhotoAction(body));
    if (result) {
      setSelectedPhoto(null);
      setPhotoConsent(false);
      if (photoInput.current) photoInput.current.value = '';
    }
  }

  async function removePhoto() {
    const result = await state.submit(removeJobSeekerProfilePhotoAction);
    if (result) setRemovePhotoOpen(false);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save(values))} className="space-y-6">
      <ProfileCard title={t('yourDetails')} description={t('draftHint')}>
        <fieldset disabled={state.busy} className="grid gap-5 md:grid-cols-2">
          <FormInput
            control={form.control}
            name="fullName"
            label={t('fullName')}
            requiredIndicator
            requiredIndicatorDescription={t('requiredForCompletion')}
            autoComplete="name"
          />
          <FormInput
            control={form.control}
            name="phone"
            label={t('phone')}
            requiredIndicator
            requiredIndicatorDescription={t('requiredForCompletion')}
            type="tel"
            autoComplete="tel"
          />
          <ProfileLocationFields
            control={form.control}
            stateName="stateName"
            cityName="cityName"
            requiredForCompletion
            busy={state.busy}
            onStateChange={() => form.setValue('cityName', '', { shouldDirty: true })}
          />
          <FormCombobox
            control={form.control}
            name="experienceLevel"
            label={t('experienceLevel')}
            requiredIndicator
            requiredIndicatorDescription={t('requiredForCompletion')}
            placeholder={t('select')}
            emptyMessage={t('noMatchingOptions')}
            options={options.map((value) => ({ value, label: t(`experienceLevels.${value}`) }))}
          />
          <div className="md:col-span-2">
            <FormTextarea
              control={form.control}
              name="experienceSummary"
              label={t('experienceSummary')}
              maxLength={2000}
            />
          </div>
          <div className="md:col-span-2">
            <FormTextarea
              control={form.control}
              name="educationSummary"
              label={t('educationSummary')}
              maxLength={2000}
            />
          </div>
          <div className="md:col-span-2">
            <FormTextarea
              control={form.control}
              name="addressText"
              label={t('detailedAddress')}
              maxLength={500}
            />
          </div>
        </fieldset>
      </ProfileCard>
      <ProfileCard title={t('profilePhoto')} description={t('profilePhotoDescription')}>
        <div className="space-y-2">
          <label htmlFor="seeker-profile-photo" className="text-sm font-medium">
            {t('profilePhoto')}
          </label>
          <Input
            id="seeker-profile-photo"
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={state.busy}
            aria-describedby="seeker-profile-photo-help"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0] ?? null;
              setPhotoError('');
              if (
                file &&
                (!jobSeekerPhotoMimeTypes.some((type) => type === file.type) ||
                  file.size === 0 ||
                  file.size > MAX_JOB_SEEKER_PHOTO_BYTES)
              ) {
                setSelectedPhoto(null);
                setPhotoError(t('profilePhotoInvalid'));
                event.currentTarget.value = '';
                return;
              }
              setSelectedPhoto(file);
              setPhotoConsent(false);
            }}
          />
          <p id="seeker-profile-photo-help" className="text-sm text-auth-muted">
            {t('profilePhotoHelp')}
          </p>
          {profile?.profilePhotoUrl && (
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Image
                src={profile.profilePhotoUrl}
                alt={t('profilePhotoAlt')}
                width={96}
                height={96}
                unoptimized
                className="size-24 rounded-full border border-auth-border object-cover"
              />
              <Button
                type="button"
                variant="outline"
                disabled={state.busy}
                onClick={() => setRemovePhotoOpen(true)}
              >
                {t('profilePhotoRemove')}
              </Button>
            </div>
          )}
          {selectedPhoto && (
            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={photoConsent}
                  disabled={state.busy}
                  onChange={(event) => setPhotoConsent(event.currentTarget.checked)}
                  className="mt-1"
                />
                <span>{t('profilePhotoConsent')}</span>
              </label>
              <Button
                type="button"
                disabled={state.busy || !photoConsent}
                onClick={() => void uploadPhoto()}
              >
                {t(profile?.profilePhotoUrl ? 'profilePhotoReplace' : 'profilePhotoUpload')}
              </Button>
            </div>
          )}
          {photoError && (
            <p role="alert" className="text-sm text-destructive">
              {photoError}
            </p>
          )}
        </div>
      </ProfileCard>
      <ProfileSkills
        control={form.control}
        initialData={skillCatalog}
        selected={profile?.skills ?? []}
        disabled={state.busy}
      />
      <ProfileSubmit
        {...state}
        completed={!!profile?.completedAt}
        onComplete={() => void form.handleSubmit((values) => save(values, true))()}
      />
      <AlertDialog open={removePhotoOpen} onOpenChange={setRemovePhotoOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('profilePhotoRemoveTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('profilePhotoRemoveDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={state.busy}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={state.busy} onClick={() => void removePhoto()}>
              {t('profilePhotoRemove')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
