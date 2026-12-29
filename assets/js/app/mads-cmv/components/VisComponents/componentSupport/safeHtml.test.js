import { describe, expect, it } from 'vitest';
import { html, sanitizeHtml, sanitizeNote, trusted, webUrl } from './safeHtml';

const ATTACK = `"><img src=x onerror='alert(1)'>`;

describe('html', () => {
  it('escapes the values for text and for attributes', () => {
    const box = document.createElement('div');
    // The test is about what the browser makes of the string.
    // oxlint-disable-next-line eslint-js/no-restricted-syntax
    box.innerHTML = html`<b title="${ATTACK}">${ATTACK}</b>`;
    expect(box.querySelector('img')).toBeNull();
    expect(box.children).toHaveLength(1);
    expect(box.firstChild.title).toBe(ATTACK);
    expect(box.firstChild.textContent).toBe(ATTACK);
  });

  it('keeps what is marked as trusted', () => {
    expect(html`<p>${trusted(html`<b>${'<'}</b>`)}</p>`).toBe(
      '<p><b>&lt;</b></p>'
    );
  });
});

describe('webUrl', () => {
  it.each(['https://example.com/a', 'http://example.com', '/media/a.png'])(
    'accepts %s',
    (url) => {
      expect(webUrl(url)).toBe(url);
    }
  );

  it.each([
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'data:text/html,x',
    'http://[',
  ])('refuses %s', (url) => {
    expect(webUrl(url)).toBeUndefined();
  });
});

describe.each([
  ['sanitizeHtml', sanitizeHtml],
  ['sanitizeNote', sanitizeNote],
])('%s', (name, sanitize) => {
  it('removes everything that can run', () => {
    const clean = sanitize(
      `<b onclick="alert(1)">ok</b><script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">a</a><form><input></form>`
    );
    expect(clean).toContain('<b>ok</b>');
    expect(clean).not.toMatch(/alert|onerror|onclick|script|<form/);
  });

  it('accepts a missing value', () => {
    expect(sanitize(undefined)).toBe('');
  });
});

describe('sanitizeNote', () => {
  it('keeps only what the editor of the notes makes', () => {
    expect(
      sanitizeNote(
        '<p class="x" style="position:fixed" data-a="1">a<img src="/x.png"></p>'
      )
    ).toBe('<p>a</p>');
  });
});
