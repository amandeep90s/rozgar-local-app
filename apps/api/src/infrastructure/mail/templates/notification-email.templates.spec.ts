import { createNotificationEmail } from '@/infrastructure/mail/templates/auth-email.templates.js';

describe('createNotificationEmail', () => {
  it('escapes notification content in HTML email output', () => {
    const content = createNotificationEmail({
      title: '<script>title</script>',
      body: 'Job: "Lead <Designer>" & team',
    });

    expect(content.html).not.toContain('<script>');
    expect(content.html).toContain('&lt;script&gt;title&lt;/script&gt;');
    expect(content.html).toContain('&quot;Lead &lt;Designer&gt;&quot; &amp; team');
    expect(content.text).toContain('Job: "Lead <Designer>" & team');
  });
});
