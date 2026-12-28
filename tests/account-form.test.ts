import { describe, expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

describe('AccountForm', () => {
  const render = createComponentRenderer();
  const component = '/src/fields/AccountForm.vue';
  const labels = {
    title: 'Account', email: 'Email', password: 'Password', signIn: 'Sign in',
    signingIn: 'Signing in', register: 'Create account', registering: 'Creating account',
    newAccount: 'New here?', hasAccount: 'Already registered?', passwordRule: 'Use 8 or more characters.',
    showPassword: 'Reveal password', hidePassword: 'Hide password',
  };
  const props = { labels, fieldPrefix: 'access', authenticate: async () => {} };

  test('links sign-in labels, password managers and the live feedback region', async () => {
    const html = await render(component, props);
    expect(html).toContain('for="access-email"');
    expect(html).toContain('id="access-email"');
    expect(html).toContain('autocomplete="username"');
    expect(html).toContain('autocomplete="current-password"');
    expect(html).toContain('aria-label="Reveal password"');
    expect(html).toContain('role="status" aria-label="Account"');
    expect(html).not.toContain(labels.passwordRule);
  });

  test('registration links the custom password guidance and locks controls while busy', async () => {
    const html = await render(component, { ...props, registering: true, busy: true, compact: true }, {
      passwordHint: () => 'Use an original phrase.',
    });
    expect(html).toContain('rm-account-form--compact');
    expect(html).toContain('autocomplete="new-password"');
    expect(html).toContain('aria-describedby="access-hint"');
    expect(html).toContain('id="access-hint"');
    expect(html).toContain('Use an original phrase.');
    expect(html.match(/<input[^>]+readonly/g)).toHaveLength(2);
    expect(html.match(/<button[^>]+disabled/g)).toHaveLength(2);
  });

  test('renders custom feedback as escaped text', async () => {
    const html = await render(component, { ...props, error: '<offline>' }, {
      feedback: ({ message }: { message: string }) => 'Problem ' + message,
    });
    expect(html).toContain('Problem &lt;offline&gt;');
    expect(html).not.toContain('<offline>');
  });
});
