import { validateEnvironment } from './validation.js';

describe('API configuration', () => {
  it('uses the default port or parses a configured port', () => {
    expect(validateEnvironment({}).PORT).toBe(3001);
    expect(validateEnvironment({ PORT: '4000' }).PORT).toBe(4000);
  });

  it.each(['', 'abc', '0', '65536', '3.5'])('rejects invalid port %s', (PORT) => {
    expect(() => validateEnvironment({ PORT })).toThrow('Invalid API configuration');
  });

  it('keeps verification uploads disabled by default and rejects invalid settings', () => {
    expect(validateEnvironment({}).CLOUDINARY_VERIFICATION_UPLOADS_ENABLED).toBe('false');
    expect(() => validateEnvironment({ CLOUDINARY_VERIFICATION_UPLOADS_ENABLED: 'yes' })).toThrow(
      'Invalid API configuration',
    );
  });

  it('keeps new user suspensions disabled by default and rejects invalid settings', () => {
    expect(validateEnvironment({}).ADMIN_USER_SUSPENSION_ENABLED).toBe('false');
    expect(
      validateEnvironment({ ADMIN_USER_SUSPENSION_ENABLED: 'true' }).ADMIN_USER_SUSPENSION_ENABLED,
    ).toBe('true');
    expect(() => validateEnvironment({ ADMIN_USER_SUSPENSION_ENABLED: 'yes' })).toThrow(
      'Invalid API configuration',
    );
  });

  it('accepts an optional HTTPS notification alert webhook', () => {
    expect(
      validateEnvironment({ NOTIFICATION_ALERT_WEBHOOK_URL: '' }).NOTIFICATION_ALERT_WEBHOOK_URL,
    ).toBeUndefined();
    expect(
      validateEnvironment({
        NOTIFICATION_ALERT_WEBHOOK_URL: 'https://alerts.example.com/notification',
      }).NOTIFICATION_ALERT_WEBHOOK_URL,
    ).toBe('https://alerts.example.com/notification');
    expect(() =>
      validateEnvironment({ NOTIFICATION_ALERT_WEBHOOK_URL: 'http://alerts.example.com' }),
    ).toThrow('Invalid API configuration');
  });
});
