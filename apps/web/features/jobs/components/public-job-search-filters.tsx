'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { useTranslations } from 'next-intl';
import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { JobSearchLocationFields } from './job-search-location-fields';

type Category = { id: string; name: string; slug: string };

const publicJobSearchParsers = {
  keyword: parseAsString,
  categoryId: parseAsString,
  stateName: parseAsString,
  cityName: parseAsString,
  employmentType: parseAsString,
  salaryMin: parseAsString,
  salaryMax: parseAsString,
  sort: parseAsString,
  page: parseAsInteger.withDefault(1),
};

export function PublicJobSearchFilters({
  categories,
  currentQuery,
  initialStateName,
  initialCityName,
}: {
  categories: Category[];
  currentQuery: string;
  initialStateName: string;
  initialCityName: string;
}) {
  const t = useTranslations('PublicJobs.search');
  const [isPending, startTransition] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [, setSearchParams] = useQueryStates(publicJobSearchParsers, {
    history: 'push',
    shallow: false,
    startTransition,
  });
  const searchValues = new URLSearchParams(currentQuery);
  const [employmentType, setEmploymentType] = useState(searchValues.get('employmentType') || 'ALL');
  const [categoryId, setCategoryId] = useState(searchValues.get('categoryId') || 'ALL');
  const [sort, setSort] = useState(searchValues.get('sort') || 'NEWEST');
  const employmentTypes = [
    { value: 'ALL', label: t('anyEmploymentType') },
    ...(
      [
        'FULL_TIME',
        'PART_TIME',
        'CONTRACT',
        'TEMPORARY',
        'DAILY_WAGE',
        'APPRENTICESHIP',
        'INTERNSHIP',
        'FREELANCE',
      ] as const
    ).map((value) => ({ value, label: t(`employmentTypes.${value}`) })),
  ];
  const sortOptions = (['NEWEST', 'OLDEST', 'SALARY_LOW', 'SALARY_HIGH'] as const).map((value) => ({
    value,
    label: t(`sortOptions.${value}`),
  }));

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = (key: string) => {
      const field = formData.get(key);
      return typeof field === 'string' && field !== '' ? field : null;
    };

    void setSearchParams({
      keyword: value('keyword'),
      categoryId: value('categoryId'),
      stateName: value('stateName'),
      cityName: value('cityName'),
      employmentType: value('employmentType'),
      salaryMin: value('salaryMin'),
      salaryMax: value('salaryMax'),
      sort: value('sort'),
      page: 1,
    });
  }

  function clearFilters() {
    void setSearchParams({
      keyword: null,
      categoryId: null,
      stateName: null,
      cityName: null,
      employmentType: null,
      salaryMin: null,
      salaryMax: null,
      sort: null,
      page: 1,
    });
  }

  return (
    <form
      method="get"
      action="/jobs"
      onSubmit={submitFilters}
      aria-busy={isPending}
      className="mt-7 rounded-3xl border border-white/60 bg-auth-surface p-4 text-auth-foreground shadow-2xl shadow-emerald-950/15 sm:p-5 lg:mt-9 lg:p-6"
    >
      <Button
        type="button"
        variant="outline"
        aria-expanded={filtersOpen}
        aria-controls="public-job-search-fields"
        onClick={() => setFiltersOpen((open) => !open)}
        className="mb-4 h-11 w-full justify-between rounded-xl border-auth-border bg-auth-canvas/50 text-auth-foreground hover:bg-auth-canvas sm:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {t(filtersOpen ? 'hideFilters' : 'showFilters')}
        </span>
        <ChevronDown
          className={`size-4 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </Button>
      <div
        id="public-job-search-fields"
        className={
          filtersOpen
            ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'
            : 'hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4'
        }
      >
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-auth-muted">{t('keyword')}</span>
          <InputGroup className="h-11 rounded-xl border-auth-border bg-auth-canvas/50">
            <InputGroupInput
              name="keyword"
              placeholder={t('keywordPlaceholder')}
              defaultValue={searchValues.get('keyword') ?? ''}
              className="h-11 text-auth-foreground placeholder:text-auth-muted"
            />
            <InputGroupAddon className="text-auth-muted">
              <Search className="size-4" aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
        </label>
        <div className="contents">
          <JobSearchLocationFields
            initialStateName={initialStateName}
            initialCityName={initialCityName}
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="employmentType" className="text-xs font-semibold text-auth-muted">
            {t('employmentType')}
          </label>
          <Select
            value={employmentType}
            onValueChange={(value) => setEmploymentType(value ?? 'ALL')}
            items={employmentTypes}
          >
            <SelectTrigger
              id="employmentType"
              className="h-11 w-full rounded-xl border-auth-border bg-auth-canvas/50"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {employmentTypes.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input
            type="hidden"
            name="employmentType"
            value={employmentType === 'ALL' ? '' : employmentType}
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="categoryId" className="text-xs font-semibold text-auth-muted">
            {t('category')}
          </label>
          <Select
            value={categoryId}
            onValueChange={(value) => setCategoryId(value ?? 'ALL')}
            items={[
              { value: 'ALL', label: t('allCategories') },
              ...categories.map(({ id, name }) => ({ value: id, label: name })),
            ]}
          >
            <SelectTrigger
              id="categoryId"
              className="h-11 w-full rounded-xl border-auth-border bg-auth-canvas/50"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('allCategories')}</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input type="hidden" name="categoryId" value={categoryId === 'ALL' ? '' : categoryId} />
        </div>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-auth-muted">{t('minimumSalary')}</span>
          <Input
            name="salaryMin"
            type="number"
            min="0"
            placeholder={t('minimumSalary')}
            defaultValue={searchValues.get('salaryMin') ?? ''}
            className="h-11 rounded-xl border-auth-border bg-auth-canvas/50"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-auth-muted">{t('maximumSalary')}</span>
          <Input
            name="salaryMax"
            type="number"
            min="0"
            placeholder={t('maximumSalary')}
            defaultValue={searchValues.get('salaryMax') ?? ''}
            className="h-11 rounded-xl border-auth-border bg-auth-canvas/50"
          />
        </label>
        <div className="grid gap-1.5">
          <label htmlFor="sort" className="text-xs font-semibold text-auth-muted">
            {t('sort')}
          </label>
          <Select
            value={sort}
            onValueChange={(value) => setSort(value ?? 'NEWEST')}
            items={sortOptions}
          >
            <SelectTrigger
              id="sort"
              className="h-11 w-full rounded-xl border-auth-border bg-auth-canvas/50"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input type="hidden" name="sort" value={sort} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-4 lg:flex-row lg:justify-end">
          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full rounded-xl bg-auth-primary text-auth-primary-foreground shadow-md shadow-auth-primary/15 hover:bg-auth-primary-hover lg:w-40"
          >
            <Search className="size-4" aria-hidden="true" />
            {t('search')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={clearFilters}
            className="h-11 w-full rounded-xl border-auth-border bg-auth-canvas/50 text-auth-foreground hover:bg-auth-canvas lg:w-40"
          >
            {t('clearFilters')}
          </Button>
        </div>
      </div>
    </form>
  );
}
