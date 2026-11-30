import type { PublicJob } from '@repo/contracts';
import type { ReactNode } from 'react';

export function JobDetail({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-auth-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 text-right font-medium whitespace-pre-wrap text-auth-foreground">
        {icon && <span className="text-auth-primary [&_svg]:size-3.5">{icon}</span>}
        {value}
      </dd>
    </div>
  );
}

export function JobScheduleDetails({
  job,
  workingHoursLabel,
  shiftDetailsLabel,
}: {
  job: Pick<PublicJob, 'workingHours' | 'shiftDetails'>;
  workingHoursLabel: string;
  shiftDetailsLabel: string;
}) {
  return (
    <>
      {job.workingHours && <JobDetail label={workingHoursLabel} value={job.workingHours} />}
      {job.shiftDetails && <JobDetail label={shiftDetailsLabel} value={job.shiftDetails} />}
    </>
  );
}
