'use client';

import { useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  removeJobSeekerSavedJobAction,
  saveJobSeekerJobAction,
} from '@/features/portals/portal-actions';
import { PortalRequestError, runPortalAction } from '@/features/portals/portal-client';

export function SaveJobButton({ jobId, initialSaved }: { jobId: string; initialSaved: boolean }) {
  const t = useTranslations('SavedJobs');
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggleSaved() {
    setBusy(true);
    setError('');
    try {
      if (saved) {
        await runPortalAction(() => removeJobSeekerSavedJobAction(jobId));
        setSaved(false);
      } else {
        await runPortalAction(() => saveJobSeekerJobAction(jobId));
        setSaved(true);
      }
    } catch (cause) {
      if (!(cause instanceof PortalRequestError)) {
        console.error('Unable to update saved job', cause);
      }
      setError(saved ? t('removeFailed') : t('saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant={saved ? 'outline' : 'secondary'}
        className="w-full"
        aria-pressed={saved}
        disabled={busy}
        onClick={() => void toggleSaved()}
      >
        {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
        {busy ? t('saving') : saved ? t('remove') : t('save')}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
