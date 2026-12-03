import { expect, test } from '@playwright/test';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { EmployerVerification } from '../features/portals/components/employer-verification';
import messages from '../messages/en.json';

const verification = {
  verificationStatus: 'NOT_SUBMITTED' as const,
  verificationLevel: 'NONE' as const,
  verificationSubmittedAt: null,
  verifiedAt: null,
  rejectionReason: null,
  verificationNote: null,
};

test('only offers evidence upload when enabled by the API', () => {
  const render = (uploadsEnabled: boolean) =>
    renderToStaticMarkup(
      <NextIntlClientProvider locale="en" messages={messages}>
        <EmployerVerification
          verification={verification}
          initialDocuments={[]}
          uploadsEnabled={uploadsEnabled}
        />
      </NextIntlClientProvider>,
    );

  const disabled = render(false);
  expect(disabled).toContain('Document uploads are currently unavailable.');
  expect(disabled).not.toContain('id="verification-document-file"');

  const enabled = render(true);
  expect(enabled).toContain('id="verification-document-file"');
  expect(enabled).not.toContain('Document uploads are currently unavailable.');
});
