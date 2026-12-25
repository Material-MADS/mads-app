const FIRST = 'abcdefghijklmnopqrstuvwxyz';
const REST = `${FIRST}0123456789`;
const LENGTH = 10;

/**
 * A new id for a view or a color tag. It starts with a letter and has only
 * letters and digits, so it can be used in element ids and CSS selectors.
 * Not a secret: do not use it to protect anything.
 */
export default function createId() {
  let id = '';
  for (let i = 0; i < LENGTH; i += 1) {
    const alphabet = i === 0 ? FIRST : REST;
    id += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return id;
}
