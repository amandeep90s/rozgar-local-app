import { expect, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';
import { useForm } from 'react-hook-form';
import { FormInput } from '../components/form/form-input';

function ExampleFields() {
  const form = useForm({ defaultValues: { required: '', completion: '', optional: '' } });

  return (
    <>
      <FormInput
        control={form.control}
        name="required"
        label="Required"
        requiredIndicator
        aria-required="true"
      />
      <FormInput
        control={form.control}
        name="completion"
        label="Profile"
        requiredIndicator
        requiredIndicatorDescription="(required to complete profile)"
      />
      <FormInput control={form.control} name="optional" label="Optional" />
    </>
  );
}

test('marks required and profile-completion fields without making drafts mandatory', () => {
  const html = renderToStaticMarkup(<ExampleFields />);

  expect(html.match(/class="text-destructive"/g)).toHaveLength(2);
  expect(html.match(/aria-required="true"/g)).toHaveLength(1);
  expect(html).toContain('(required to complete profile)');
  expect(html).not.toContain(' required=""');
});
