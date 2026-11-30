import {
  getNotificationEmailFooter,
  localizeNotificationContent,
} from '@/modules/notifications/notification-content.js';

describe('localizeNotificationContent', () => {
  const notification = {
    type: 'APPLICATION_STATUS_CHANGED' as const,
    title: 'Application status updated',
    body: 'Your application status changed.',
    data: { status: 'REVIEWING', jobTitle: 'Designer' },
  };

  it.each([
    ['en-IN', 'Application status updated', 'Your application for "Designer" is now under review.'],
    ['hi', 'आवेदन की स्थिति अपडेट हुई', '"Designer" के लिए आपके आवेदन की स्थिति अब समीक्षा में है।'],
    ['pa', 'ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਅੱਪਡੇਟ ਹੋਈ', '"Designer" ਲਈ ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਹੁਣ ਸਮੀਖਿਆ ਅਧੀਨ ਹੈ।'],
  ])('localizes application updates for %s', (locale, title, body) => {
    const result = localizeNotificationContent(notification, locale);

    expect(result).toEqual({ title, body });
  });

  it('uses localized generic copy when older events have no template data', () => {
    const result = localizeNotificationContent({ ...notification, data: null }, 'hi');

    expect(result).toEqual({
      title: 'आवेदन की स्थिति अपडेट हुई',
      body: 'आपके आवेदन की स्थिति अपडेट की गई है।',
    });
  });

  it('localizes report notifications by resource type', () => {
    const result = localizeNotificationContent(
      {
        type: 'SYSTEM',
        title: 'Your report has been reviewed',
        body: 'An administrator has completed the review of your report.',
        data: { status: 'CLOSED' },
        resourceType: 'REPORT',
      },
      'pa',
    );

    expect(result.title).toBe('ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਦੀ ਸਮੀਖਿਆ ਹੋ ਗਈ');
  });

  it('localizes restored-job notifications and the email footer', () => {
    const result = localizeNotificationContent(
      {
        type: 'SYSTEM',
        title: 'Job listing restored',
        body: 'Your job listing was restored.',
        data: { jobTitle: 'Designer' },
        resourceType: 'JOB',
      },
      'hi',
    );

    expect(result).toEqual({
      title: 'नौकरी की सूची बहाल हुई',
      body: 'आपकी नौकरी की सूची "Designer" बहाल कर दी गई है।',
    });
    expect(getNotificationEmailFooter('hi')).toBe(
      'यह अपडेट देखने के लिए अपने RozgarLocal खाते में साइन इन करें।',
    );
  });

  it('preserves unknown notification content and falls back to English for unsupported locales', () => {
    const result = localizeNotificationContent(
      {
        type: 'SAFETY_NOTICE',
        title: 'Safety notice',
        body: 'Please review this notice.',
        data: null,
      },
      'fr',
    );

    expect(result).toEqual({ title: 'Safety notice', body: 'Please review this notice.' });
  });
});
