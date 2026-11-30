import { expect, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';
import { JobScheduleDetails } from '../features/jobs/components/job-schedule-details';

test('shows supplied working hours and shift details', () => {
  const html = renderToStaticMarkup(
    <dl>
      <JobScheduleDetails
        job={{ workingHours: '9 am to 5 pm', shiftDetails: 'Monday to Friday' }}
        workingHoursLabel="Working hours"
        shiftDetailsLabel="Shift details"
      />
    </dl>,
  );

  expect(html).toContain('<dt class="text-auth-muted">Working hours</dt>');
  expect(html).toContain('9 am to 5 pm');
  expect(html).toContain('<dt class="text-auth-muted">Shift details</dt>');
  expect(html).toContain('Monday to Friday');
});

test('omits schedule fields that were not supplied', () => {
  const html = renderToStaticMarkup(
    <dl>
      <JobScheduleDetails
        job={{ workingHours: null, shiftDetails: 'Night shift' }}
        workingHoursLabel="Working hours"
        shiftDetailsLabel="Shift details"
      />
    </dl>,
  );

  expect(html).not.toContain('Working hours');
  expect(html).toContain('Night shift');
});
