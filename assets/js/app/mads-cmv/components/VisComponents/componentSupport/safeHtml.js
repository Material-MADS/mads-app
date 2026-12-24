// Everything in a workspace or a data source may come from another user: names,
// columns, cells, options, saved results and even the IDs of the views. These
// helpers put such values in the page without letting them act as HTML.
//
// Prefer React elements or jQuery's .text(), which need none of this.
import escape from 'lodash/escape';
import DOMPurify from 'dompurify';

class SafeHtml {
  constructor(value) {
    this.value = value;
  }
}

/** Mark a string that was made by `html` or `sanitize...`, for use inside `html`. */
export const trusted = (value) => new SafeHtml(value);

/**
 * Template tag that escapes every value, for text and for quoted attributes:
 *   $(node).append(html`<b title="${title}">${name}</b>`)
 */
export const html = (strings, ...values) =>
  strings.reduce((result, string, i) => {
    const value = values[i - 1];
    return (
      result +
      (value instanceof SafeHtml ? value.value : escape(value)) +
      string
    );
  });

/** The given URL if it is a web address, otherwise undefined (javascript:, data:...). */
export const webUrl = (url) => {
  try {
    return ['http:', 'https:'].includes(
      new URL(url, window.location.href).protocol
    )
      ? url
      : undefined;
  } catch (error) {
    return undefined;
  }
};

/** Remove everything that can run from HTML that is meant to be HTML. */
export const sanitizeHtml = (dirty) =>
  DOMPurify.sanitize(dirty || '', { FORBID_TAGS: ['form', 'style'] });

/** The same for a note: only what the toolbar of its editor makes (NotesForm). */
export const sanitizeNote = (dirty) =>
  DOMPurify.sanitize(dirty || '', {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'ul',
      'ol',
      'li',
      'a',
    ],
    ALLOWED_ATTR: ['href', 'rel', 'target'],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
