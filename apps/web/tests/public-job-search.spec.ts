import { expect, test } from '@playwright/test';
import { publicJobSearchPageHref } from '../features/jobs/public-job-search-query';

test('job search pagination changes page while retaining every active filter', () => {
  const filters =
    'keyword=warehouse+assistant&categoryId=01900000-0000-7000-8000-000000000001&stateName=Punjab&cityName=Ludhiana&employmentType=FULL_TIME&salaryMin=12000&salaryMax=30000&sort=SALARY_HIGH&pageSize=20&page=4';

  const href = publicJobSearchPageHref(filters, 3);
  const params = new URLSearchParams(href.slice(1));

  expect(params.get('page')).toBe('3');
  expect(params.get('keyword')).toBe('warehouse assistant');
  expect(params.get('categoryId')).toBe('01900000-0000-7000-8000-000000000001');
  expect(params.get('stateName')).toBe('Punjab');
  expect(params.get('cityName')).toBe('Ludhiana');
  expect(params.get('employmentType')).toBe('FULL_TIME');
  expect(params.get('salaryMin')).toBe('12000');
  expect(params.get('salaryMax')).toBe('30000');
  expect(params.get('sort')).toBe('SALARY_HIGH');
  expect(params.get('pageSize')).toBe('20');
});
