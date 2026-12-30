import { expect, it, vi } from 'vitest';
import { waitFor } from '@testing-library/dom';

// The advisor is drawn after this script has sent its first message.
it('shows the message that was sent before the advisor was drawn', async () => {
  localStorage.setItem('cadsAdvisorEnabled', 'true');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});

  await import('./advisor-bootstrap');

  await waitFor(() =>
    expect(document.body.textContent).toContain('Welcome to CADS')
  );
  // React warns when it is started the old way.
  const messages = error.mock.calls.map(([message]) => String(message));
  expect(messages.filter((m) => m.includes('ReactDOM.render'))).toEqual([]);
});
