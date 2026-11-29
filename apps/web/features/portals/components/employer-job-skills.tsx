'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Control } from 'react-hook-form';
import { useWatch } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import type { JobSeekerSkillsResponse } from '@repo/contracts';
import { FormCheckboxGroup } from '@/components/form/form-checkbox-group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { JOB_SEEKER_SKILLS_PAGE_SIZE } from '../portal-config';
import { listPublicSkillsAction } from '../portal-actions';
import { runPortalAction } from '../portal-client';
import type { JobFormValues } from '../job-form-schema';

export function EmployerJobSkills({
  control,
  initialData,
  selectedSkills,
  disabled,
}: {
  control: Control<JobFormValues>;
  initialData: JobSeekerSkillsResponse;
  selectedSkills: JobSeekerSkillsResponse['items'];
  disabled: boolean;
}) {
  const t = useTranslations('Portal');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const skillIds = useWatch({ control, name: 'skillIds' });

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  const query = useQuery({
    queryKey: ['portal', 'employer-job-skills', search, page],
    queryFn: () =>
      runPortalAction(() =>
        listPublicSkillsAction({
          page,
          pageSize: JOB_SEEKER_SKILLS_PAGE_SIZE,
          ...(search ? { search } : {}),
        }),
      ),
    initialData: !search && page === 1 ? initialData : undefined,
    staleTime: 30_000,
    retry: false,
  });
  const options = [
    ...new Map(
      [
        ...selectedSkills.filter((skill) => skillIds.includes(skill.id)),
        ...(query.data?.items ?? []),
      ].map((skill) => [skill.id, skill]),
    ).values(),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-auth-border bg-auth-canvas/60 px-4 py-3">
        <p className="text-sm font-medium text-auth-foreground">
          {t('skillsSelected', { count: skillIds.length })}
        </p>
        <div
          role="progressbar"
          aria-label={t('skillsSelected', { count: skillIds.length })}
          aria-valuemin={0}
          aria-valuemax={50}
          aria-valuenow={Math.min(skillIds.length, 50)}
          className="h-2 w-full overflow-hidden rounded-full bg-auth-border sm:max-w-44"
        >
          <div
            className="h-full rounded-full bg-auth-primary transition-[width]"
            style={{ width: `${Math.min(skillIds.length, 50) * 2}%` }}
          />
        </div>
      </div>
      <Input
        value={input}
        maxLength={100}
        aria-label={t('searchSkills')}
        placeholder={t('searchSkills')}
        disabled={disabled}
        onChange={(event) => setInput(event.target.value)}
      />
      {query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t('requestFailed')}{' '}
          <Button type="button" variant="outline" onClick={() => void query.refetch()}>
            {t('retry')}
          </Button>
        </p>
      ) : query.isPending ? (
        <p role="status" className="text-sm text-auth-muted">
          {t('loading')}
        </p>
      ) : (
        <FormCheckboxGroup
          control={control}
          name="skillIds"
          label={t('skills')}
          disabled={disabled}
          className="sm:grid-cols-2 lg:grid-cols-3"
          options={options.map((skill) => ({
            value: skill.id,
            label: skill.name,
            disabled: skillIds.length >= 50 && !skillIds.includes(skill.id),
          }))}
        />
      )}
      {!query.isPending && !query.isError && options.length === 0 && (
        <p className="text-sm text-auth-muted">{t('noSkills')}</p>
      )}
      <div className="flex items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={page === 1 || query.isFetching || disabled}
          onClick={() => setPage((current) => current - 1)}
        >
          {t('previous')}
        </Button>
        <span
          aria-current="page"
          className="flex size-10 items-center justify-center rounded-xl bg-auth-canvas text-sm font-medium text-auth-foreground"
        >
          {page}
        </span>
        <Button
          type="button"
          variant="outline"
          disabled={!query.data?.pageInfo.hasNextPage || query.isFetching || disabled}
          onClick={() => setPage((current) => current + 1)}
        >
          {t('next')}
        </Button>
      </div>
    </div>
  );
}
