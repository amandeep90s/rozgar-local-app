import type { NotificationType } from '@repo/contracts';

type Locale = 'en' | 'hi' | 'pa';
type ApplicationStatus =
  'APPLIED' | 'REVIEWING' | 'SHORTLISTED' | 'CONTACTED' | 'HIRED' | 'REJECTED' | 'WITHDRAWN';

type NotificationMessages = {
  applicationSubmittedTitle: string;
  applicationSubmittedBody: string;
  applicationSubmittedGenericBody: string;
  applicationWithdrawnTitle: string;
  applicationWithdrawnBody: string;
  applicationWithdrawnGenericBody: string;
  applicationStatusTitle: string;
  applicationStatusBody: string;
  applicationStatusGenericBody: string;
  applicationStatusUnknownBody: string;
  newApplicationTitle: string;
  newApplicationBody: string;
  newApplicationGenericBody: string;
  verificationSubmittedTitle: string;
  verificationSubmittedBody: string;
  verificationApprovedTitle: string;
  verificationApprovedBody: string;
  verificationRejectedTitle: string;
  verificationRejectedBody: string;
  verificationNeedsInfoTitle: string;
  verificationNeedsInfoBody: string;
  jobApprovedTitle: string;
  jobApprovedBody: string;
  jobApprovedGenericBody: string;
  jobRejectedTitle: string;
  jobRejectedBody: string;
  jobRejectedGenericBody: string;
  jobPausedTitle: string;
  jobPausedBody: string;
  jobPausedGenericBody: string;
  jobRemovedTitle: string;
  jobRemovedBody: string;
  jobRemovedGenericBody: string;
  jobRestoredTitle: string;
  jobRestoredBody: string;
  jobRestoredGenericBody: string;
  reportReviewedTitle: string;
  reportReviewedBody: string;
  reasonLabel: string;
  emailFooter: string;
};

const messages: Record<Locale, NotificationMessages> = {
  en: {
    applicationSubmittedTitle: 'Application submitted',
    applicationSubmittedBody: 'Your application for "{jobTitle}" was submitted.',
    applicationSubmittedGenericBody: 'Your job application was submitted.',
    applicationWithdrawnTitle: 'Application withdrawn',
    applicationWithdrawnBody: 'Your application for "{jobTitle}" was withdrawn.',
    applicationWithdrawnGenericBody: 'Your job application was withdrawn.',
    applicationStatusTitle: 'Application status updated',
    applicationStatusBody: 'Your application for "{jobTitle}" is now {status}.',
    applicationStatusGenericBody: 'Your application status is now {status}.',
    applicationStatusUnknownBody: 'Your application status was updated.',
    newApplicationTitle: 'New job application',
    newApplicationBody: 'A job seeker applied for "{jobTitle}".',
    newApplicationGenericBody: 'A job seeker applied to one of your jobs.',
    verificationSubmittedTitle: 'Verification submitted',
    verificationSubmittedBody: 'Your employer verification was submitted for review.',
    verificationApprovedTitle: 'Employer verification approved',
    verificationApprovedBody: 'Your employer verification has been approved.',
    verificationRejectedTitle: 'Employer verification not approved',
    verificationRejectedBody: 'Your employer verification was not approved.',
    verificationNeedsInfoTitle: 'More verification information required',
    verificationNeedsInfoBody: 'Please provide more information for your employer verification.',
    jobApprovedTitle: 'Job approved',
    jobApprovedBody: 'Your job listing "{jobTitle}" was approved.',
    jobApprovedGenericBody: 'Your job listing was approved.',
    jobRejectedTitle: 'Job listing not approved',
    jobRejectedBody: 'Your job listing "{jobTitle}" was not approved.',
    jobRejectedGenericBody: 'Your job listing was not approved.',
    jobPausedTitle: 'Job listing paused',
    jobPausedBody: 'Your job listing "{jobTitle}" was paused.',
    jobPausedGenericBody: 'Your job listing was paused.',
    jobRemovedTitle: 'Job listing removed',
    jobRemovedBody: 'Your job listing "{jobTitle}" was removed.',
    jobRemovedGenericBody: 'Your job listing was removed.',
    jobRestoredTitle: 'Job listing restored',
    jobRestoredBody: 'Your job listing "{jobTitle}" was restored.',
    jobRestoredGenericBody: 'Your job listing was restored.',
    reportReviewedTitle: 'Your report has been reviewed',
    reportReviewedBody: 'An administrator has completed the review of your report.',
    reasonLabel: 'Reason:',
    emailFooter: 'Sign in to your RozgarLocal account to view this update.',
  },
  hi: {
    applicationSubmittedTitle: 'आवेदन जमा हो गया',
    applicationSubmittedBody: '"{jobTitle}" के लिए आपका आवेदन जमा हो गया है।',
    applicationSubmittedGenericBody: 'आपका नौकरी आवेदन जमा हो गया है।',
    applicationWithdrawnTitle: 'आवेदन वापस लिया गया',
    applicationWithdrawnBody: '"{jobTitle}" के लिए आपका आवेदन वापस ले लिया गया है।',
    applicationWithdrawnGenericBody: 'आपका नौकरी आवेदन वापस ले लिया गया है।',
    applicationStatusTitle: 'आवेदन की स्थिति अपडेट हुई',
    applicationStatusBody: '"{jobTitle}" के लिए आपके आवेदन की स्थिति अब {status} है।',
    applicationStatusGenericBody: 'आपके आवेदन की स्थिति अब {status} है।',
    applicationStatusUnknownBody: 'आपके आवेदन की स्थिति अपडेट की गई है।',
    newApplicationTitle: 'नया नौकरी आवेदन',
    newApplicationBody: 'एक नौकरी चाहने वाले ने "{jobTitle}" के लिए आवेदन किया है।',
    newApplicationGenericBody: 'एक नौकरी चाहने वाले ने आपकी नौकरी के लिए आवेदन किया है।',
    verificationSubmittedTitle: 'सत्यापन जमा हुआ',
    verificationSubmittedBody: 'आपका नियोक्ता सत्यापन समीक्षा के लिए जमा कर दिया गया है।',
    verificationApprovedTitle: 'नियोक्ता सत्यापन स्वीकृत',
    verificationApprovedBody: 'आपका नियोक्ता सत्यापन स्वीकृत हो गया है।',
    verificationRejectedTitle: 'नियोक्ता सत्यापन स्वीकृत नहीं हुआ',
    verificationRejectedBody: 'आपका नियोक्ता सत्यापन स्वीकृत नहीं हुआ।',
    verificationNeedsInfoTitle: 'सत्यापन के लिए अधिक जानकारी चाहिए',
    verificationNeedsInfoBody: 'कृपया अपने नियोक्ता सत्यापन के लिए अधिक जानकारी दें।',
    jobApprovedTitle: 'नौकरी स्वीकृत',
    jobApprovedBody: 'आपकी नौकरी की सूची "{jobTitle}" स्वीकृत हो गई है।',
    jobApprovedGenericBody: 'आपकी नौकरी की सूची स्वीकृत हो गई है।',
    jobRejectedTitle: 'नौकरी की सूची स्वीकृत नहीं हुई',
    jobRejectedBody: 'आपकी नौकरी की सूची "{jobTitle}" स्वीकृत नहीं हुई।',
    jobRejectedGenericBody: 'आपकी नौकरी की सूची स्वीकृत नहीं हुई।',
    jobPausedTitle: 'नौकरी की सूची रोक दी गई',
    jobPausedBody: 'आपकी नौकरी की सूची "{jobTitle}" रोक दी गई है।',
    jobPausedGenericBody: 'आपकी नौकरी की सूची रोक दी गई है।',
    jobRemovedTitle: 'नौकरी की सूची हटाई गई',
    jobRemovedBody: 'आपकी नौकरी की सूची "{jobTitle}" हटा दी गई है।',
    jobRemovedGenericBody: 'आपकी नौकरी की सूची हटा दी गई है।',
    jobRestoredTitle: 'नौकरी की सूची बहाल हुई',
    jobRestoredBody: 'आपकी नौकरी की सूची "{jobTitle}" बहाल कर दी गई है।',
    jobRestoredGenericBody: 'आपकी नौकरी की सूची बहाल कर दी गई है।',
    reportReviewedTitle: 'आपकी रिपोर्ट की समीक्षा हो गई',
    reportReviewedBody: 'एक व्यवस्थापक ने आपकी रिपोर्ट की समीक्षा पूरी कर ली है।',
    reasonLabel: 'कारण:',
    emailFooter: 'यह अपडेट देखने के लिए अपने RozgarLocal खाते में साइन इन करें।',
  },
  pa: {
    applicationSubmittedTitle: 'ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਹੋ ਗਈ',
    applicationSubmittedBody: '"{jobTitle}" ਲਈ ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਹੋ ਗਈ ਹੈ।',
    applicationSubmittedGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਲਈ ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਹੋ ਗਈ ਹੈ।',
    applicationWithdrawnTitle: 'ਅਰਜ਼ੀ ਵਾਪਸ ਲਈ ਗਈ',
    applicationWithdrawnBody: '"{jobTitle}" ਲਈ ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਵਾਪਸ ਲੈ ਲਈ ਗਈ ਹੈ।',
    applicationWithdrawnGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਲਈ ਅਰਜ਼ੀ ਵਾਪਸ ਲੈ ਲਈ ਗਈ ਹੈ।',
    applicationStatusTitle: 'ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਅੱਪਡੇਟ ਹੋਈ',
    applicationStatusBody: '"{jobTitle}" ਲਈ ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਹੁਣ {status} ਹੈ।',
    applicationStatusGenericBody: 'ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਹੁਣ {status} ਹੈ।',
    applicationStatusUnknownBody: 'ਤੁਹਾਡੀ ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ ਅੱਪਡੇਟ ਕੀਤੀ ਗਈ ਹੈ।',
    newApplicationTitle: 'ਨਵੀਂ ਨੌਕਰੀ ਦੀ ਅਰਜ਼ੀ',
    newApplicationBody: 'ਇੱਕ ਨੌਕਰੀ ਲੱਭਣ ਵਾਲੇ ਨੇ "{jobTitle}" ਲਈ ਅਰਜ਼ੀ ਦਿੱਤੀ ਹੈ।',
    newApplicationGenericBody: 'ਇੱਕ ਨੌਕਰੀ ਲੱਭਣ ਵਾਲੇ ਨੇ ਤੁਹਾਡੀ ਨੌਕਰੀ ਲਈ ਅਰਜ਼ੀ ਦਿੱਤੀ ਹੈ।',
    verificationSubmittedTitle: 'ਤਸਦੀਕ ਜਮ੍ਹਾਂ ਹੋ ਗਈ',
    verificationSubmittedBody: 'ਤੁਹਾਡੀ ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਸਮੀਖਿਆ ਲਈ ਜਮ੍ਹਾਂ ਹੋ ਗਈ ਹੈ।',
    verificationApprovedTitle: 'ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਮਨਜ਼ੂਰ ਹੋ ਗਈ',
    verificationApprovedBody: 'ਤੁਹਾਡੀ ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਮਨਜ਼ੂਰ ਹੋ ਗਈ ਹੈ।',
    verificationRejectedTitle: 'ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਮਨਜ਼ੂਰ ਨਹੀਂ ਹੋਈ',
    verificationRejectedBody: 'ਤੁਹਾਡੀ ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਮਨਜ਼ੂਰ ਨਹੀਂ ਹੋਈ।',
    verificationNeedsInfoTitle: 'ਤਸਦੀਕ ਲਈ ਹੋਰ ਜਾਣਕਾਰੀ ਲੋੜੀਂਦੀ ਹੈ',
    verificationNeedsInfoBody: 'ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਰੁਜ਼ਗਾਰਦਾਤਾ ਤਸਦੀਕ ਲਈ ਹੋਰ ਜਾਣਕਾਰੀ ਦਿਓ।',
    jobApprovedTitle: 'ਨੌਕਰੀ ਮਨਜ਼ੂਰ ਹੋ ਗਈ',
    jobApprovedBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ "{jobTitle}" ਮਨਜ਼ੂਰ ਹੋ ਗਈ ਹੈ।',
    jobApprovedGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਮਨਜ਼ੂਰ ਹੋ ਗਈ ਹੈ।',
    jobRejectedTitle: 'ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਮਨਜ਼ੂਰ ਨਹੀਂ ਹੋਈ',
    jobRejectedBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ "{jobTitle}" ਮਨਜ਼ੂਰ ਨਹੀਂ ਹੋਈ।',
    jobRejectedGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਮਨਜ਼ੂਰ ਨਹੀਂ ਹੋਈ।',
    jobPausedTitle: 'ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਰੋਕੀ ਗਈ',
    jobPausedBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ "{jobTitle}" ਰੋਕ ਦਿੱਤੀ ਗਈ ਹੈ।',
    jobPausedGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਰੋਕ ਦਿੱਤੀ ਗਈ ਹੈ।',
    jobRemovedTitle: 'ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਹਟਾਈ ਗਈ',
    jobRemovedBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ "{jobTitle}" ਹਟਾ ਦਿੱਤੀ ਗਈ ਹੈ।',
    jobRemovedGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਹਟਾ ਦਿੱਤੀ ਗਈ ਹੈ।',
    jobRestoredTitle: 'ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਮੁੜ ਬਹਾਲ ਹੋਈ',
    jobRestoredBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ "{jobTitle}" ਮੁੜ ਬਹਾਲ ਕੀਤੀ ਗਈ ਹੈ।',
    jobRestoredGenericBody: 'ਤੁਹਾਡੀ ਨੌਕਰੀ ਦੀ ਸੂਚੀ ਮੁੜ ਬਹਾਲ ਕੀਤੀ ਗਈ ਹੈ।',
    reportReviewedTitle: 'ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਦੀ ਸਮੀਖਿਆ ਹੋ ਗਈ',
    reportReviewedBody: 'ਇੱਕ ਪ੍ਰਬੰਧਕ ਨੇ ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਦੀ ਸਮੀਖਿਆ ਪੂਰੀ ਕਰ ਲਈ ਹੈ।',
    reasonLabel: 'ਕਾਰਨ:',
    emailFooter: 'ਇਹ ਅੱਪਡੇਟ ਦੇਖਣ ਲਈ ਆਪਣੇ RozgarLocal ਖਾਤੇ ਵਿੱਚ ਸਾਈਨ ਇਨ ਕਰੋ।',
  },
};

const applicationStatuses: Record<Locale, Record<ApplicationStatus, string>> = {
  en: {
    APPLIED: 'submitted',
    REVIEWING: 'under review',
    SHORTLISTED: 'shortlisted',
    CONTACTED: 'contacted',
    HIRED: 'hired',
    REJECTED: 'rejected',
    WITHDRAWN: 'withdrawn',
  },
  hi: {
    APPLIED: 'जमा',
    REVIEWING: 'समीक्षा में',
    SHORTLISTED: 'चयनित सूची में',
    CONTACTED: 'संपर्क किया गया',
    HIRED: 'नियुक्त',
    REJECTED: 'अस्वीकृत',
    WITHDRAWN: 'वापस लिया गया',
  },
  pa: {
    APPLIED: 'ਜਮ੍ਹਾਂ',
    REVIEWING: 'ਸਮੀਖਿਆ ਅਧੀਨ',
    SHORTLISTED: 'ਚੁਣੀ ਸੂਚੀ ਵਿੱਚ',
    CONTACTED: 'ਸੰਪਰਕ ਕੀਤਾ ਗਿਆ',
    HIRED: 'ਨਿਯੁਕਤ',
    REJECTED: 'ਰੱਦ',
    WITHDRAWN: 'ਵਾਪਸ ਲਈ ਗਈ',
  },
};

type NotificationContentInput = {
  type: NotificationType;
  title: string;
  body: string;
  data: unknown;
  resourceType?: string | null;
};

export function localizeNotificationContent(
  notification: NotificationContentInput,
  preferredLanguage: string,
) {
  const locale = getLocale(preferredLanguage);
  const copy = messages[locale];
  const jobTitle = getString(notification.data, 'jobTitle');
  const status = getString(notification.data, 'status');
  const reason =
    getString(notification.data, 'reason') ?? getString(notification.data, 'reviewNote');

  switch (notification.type) {
    case 'APPLICATION_SUBMITTED':
      return {
        title: copy.applicationSubmittedTitle,
        body: jobTitle
          ? format(copy.applicationSubmittedBody, { jobTitle })
          : copy.applicationSubmittedGenericBody,
      };
    case 'APPLICATION_STATUS_CHANGED':
      if (status === 'WITHDRAWN') {
        return {
          title: copy.applicationWithdrawnTitle,
          body: jobTitle
            ? format(copy.applicationWithdrawnBody, { jobTitle })
            : copy.applicationWithdrawnGenericBody,
        };
      }
      if (!status) {
        return { title: copy.applicationStatusTitle, body: copy.applicationStatusUnknownBody };
      }
      return {
        title: copy.applicationStatusTitle,
        body: format(jobTitle ? copy.applicationStatusBody : copy.applicationStatusGenericBody, {
          jobTitle: jobTitle ?? '',
          status: getLocalizedStatus(locale, status),
        }),
      };
    case 'NEW_APPLICATION_RECEIVED':
      return {
        title: copy.newApplicationTitle,
        body: jobTitle
          ? format(copy.newApplicationBody, { jobTitle })
          : copy.newApplicationGenericBody,
      };
    case 'EMPLOYER_VERIFICATION_SUBMITTED':
      return { title: copy.verificationSubmittedTitle, body: copy.verificationSubmittedBody };
    case 'EMPLOYER_VERIFICATION_APPROVED':
      return { title: copy.verificationApprovedTitle, body: copy.verificationApprovedBody };
    case 'EMPLOYER_VERIFICATION_REJECTED':
      return {
        title: copy.verificationRejectedTitle,
        body: appendReason(copy.verificationRejectedBody, reason, copy.reasonLabel),
      };
    case 'EMPLOYER_VERIFICATION_NEEDS_INFO':
      return {
        title: copy.verificationNeedsInfoTitle,
        body: appendReason(copy.verificationNeedsInfoBody, reason, copy.reasonLabel),
      };
    case 'JOB_APPROVED':
      return {
        title: copy.jobApprovedTitle,
        body: jobTitle ? format(copy.jobApprovedBody, { jobTitle }) : copy.jobApprovedGenericBody,
      };
    case 'JOB_REJECTED':
      return {
        title: copy.jobRejectedTitle,
        body: appendReason(
          jobTitle ? format(copy.jobRejectedBody, { jobTitle }) : copy.jobRejectedGenericBody,
          reason,
          copy.reasonLabel,
        ),
      };
    case 'JOB_PAUSED':
      return {
        title: copy.jobPausedTitle,
        body: appendReason(
          jobTitle ? format(copy.jobPausedBody, { jobTitle }) : copy.jobPausedGenericBody,
          reason,
          copy.reasonLabel,
        ),
      };
    case 'JOB_REMOVED':
      return {
        title: copy.jobRemovedTitle,
        body: appendReason(
          jobTitle ? format(copy.jobRemovedBody, { jobTitle }) : copy.jobRemovedGenericBody,
          reason,
          copy.reasonLabel,
        ),
      };
    case 'SYSTEM':
      if (notification.resourceType === 'REPORT') {
        return { title: copy.reportReviewedTitle, body: copy.reportReviewedBody };
      }
      if (notification.resourceType === 'JOB') {
        return {
          title: copy.jobRestoredTitle,
          body: jobTitle ? format(copy.jobRestoredBody, { jobTitle }) : copy.jobRestoredGenericBody,
        };
      }
      return { title: notification.title, body: notification.body };
    default:
      return { title: notification.title, body: notification.body };
  }
}

export function getNotificationEmailFooter(preferredLanguage: string) {
  return messages[getLocale(preferredLanguage)].emailFooter;
}

function getLocale(preferredLanguage: string): Locale {
  const language = preferredLanguage.toLowerCase().split('-')[0];
  return language === 'hi' || language === 'pa' ? language : 'en';
}

function getString(data: unknown, key: string): string | undefined {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return undefined;
  const value = Reflect.get(data, key);
  return typeof value === 'string' ? value : undefined;
}

function format(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => values[key] ?? '');
}

function appendReason(body: string, reason: string | undefined, label: string) {
  return reason ? `${body}\n${label} ${reason}` : body;
}

function getLocalizedStatus(locale: Locale, status: string) {
  if (Object.prototype.hasOwnProperty.call(applicationStatuses.en, status)) {
    return applicationStatuses[locale][status as ApplicationStatus];
  }
  return status.toLowerCase().replaceAll('_', ' ');
}
