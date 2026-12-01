'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  jobSeekerProfileUpdateSchema,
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

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const supportedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1];
      if (base64) resolve(base64);
      else reject(new Error('Invalid image data'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read image'));
    reader.readAsDataURL(file);
  });
}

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
    try {
      const base64Data = await fileToBase64(selectedPhoto);
      const result = await state.submit(() =>
        uploadJobSeekerProfilePhotoAction({
          mimeType: selectedPhoto.type as (typeof supportedPhotoTypes)[number],
          base64Data,
        }),
      );
      if (result) setSelectedPhoto(null);
    } catch {
      setPhotoError(t('profilePhotoReadFailed'));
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
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={state.busy}
            aria-describedby="seeker-profile-photo-help"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0] ?? null;
              setPhotoError('');
              if (
                file &&
                (!supportedPhotoTypes.includes(file.type as (typeof supportedPhotoTypes)[number]) ||
                  file.size === 0 ||
                  file.size > MAX_PHOTO_BYTES)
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
