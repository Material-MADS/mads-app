import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The rules in .oxlintrc.json that protect the users run through a part of
// oxlint that is still alpha (JS plugins). Make sure that they find what they
// are for, also after an update.
const CASES = [
  // Text of other users that would act as HTML
  [
    'a.jsx',
    'export default (x) => <p dangerouslySetInnerHTML={{ __html: x }} />;',
    'no-restricted-syntax',
  ],
  [
    'b.js',
    'export default (el, x) => { el.innerHTML = x; };',
    'no-restricted-syntax',
  ],
  [
    'c.js',
    'export default (x) => $("#a").html(`<b>${x}</b>`);',
    'no-restricted-syntax',
  ],
  [
    'd.js',
    'export default (x) => $("#a").append("<b>" + x);',
    'no-restricted-syntax',
  ],
  [
    'e.js',
    'export default (B, x) => new B.HTMLTemplateFormatter({ template: x });',
    'no-restricted-syntax',
  ],
  [
    'f.js',
    'export default (B) => new B.HoverTool({ tooltips: "<b>@a</b>" });',
    'no-restricted-syntax',
  ],
  ['l.js', 'export default (x) => $("#a").html(x);', 'no-restricted-syntax'],
  [
    'm.js',
    'export default (x) => $("#a").find("p").append(x.name);',
    'no-restricted-syntax',
  ],
  [
    'n.js',
    'export default (el, x) => { el["innerHTML"] = x; };',
    'no-restricted-syntax',
  ],
  [
    'o.js',
    'export default (el, x) => { el.outerHTML = x; };',
    'no-restricted-syntax',
  ],
  [
    'p.js',
    'export default (el, x) => el.insertAdjacentHTML("beforeend", x);',
    'no-restricted-syntax',
  ],
  [
    'r.js',
    'export default (read) => $("#a").html(read());',
    'no-restricted-syntax',
  ],
  [
    's.js',
    'export default (x) => $("#a").append(x.read());',
    'no-restricted-syntax',
  ],
  [
    't.js',
    'export default (el, x) => el.insertAdjacentHTML("beforeend", `<b>${x}</b>`);',
    'no-restricted-syntax',
  ],
  // Removed from React in version 17 or later
  [
    'u.jsx',
    "import { Component } from 'react'; export default class A extends Component { componentWillMount = () => {}; }",
    'no-restricted-syntax',
  ],
  [
    'q.jsx',
    "import { Component } from 'react'; export default class A extends Component { componentWillMount() {} }",
    'no-restricted-syntax',
  ],
  // Tools that must not end up in the app
  ['g.js', "import '@storybook/react';", 'no-restricted-imports'],
  ['v.js', "import 'storybook/actions';", 'no-restricted-imports'],
  ['h.js', "import 'postcss-x';", 'no-restricted-imports'],
  ['y.jsx', "import 'semantic-ui-react';", 'no-restricted-imports'],
  ['z.test.jsx', "import 'semantic-ui-react';", 'no-restricted-imports'],
  // React 19 ignores them, without a message
  [
    'aa.jsx',
    'export default function A({ b }) { return b; } A.defaultProps = { b: 1 };',
    'no-function-default-props',
  ],
  [
    'ab.jsx',
    'const A = ({ b }) => b; A.defaultProps = { b: 1 }; export default A;',
    'no-function-default-props',
  ],
  // A new object each time would run the effects that depend on it again
  [
    'ac.jsx',
    "import React from 'react'; export default function A({ b = [] }) { return <p>{b}</p>; }",
    'no-object-type-as-default-prop',
  ],
  ['i.js', 'export default () => missing();', 'no-undef'],
  ['j.jsx', 'export default () => <Missing />;', 'jsx-no-undef'],
  [
    'k.jsx',
    "import { useRef } from 'react'; export default (a) => { if (a) useRef(); };",
    'rules-of-hooks',
  ],
  [
    'w.jsx',
    "import { Label } from './ui'; export default 1;",
    'no-unused-imports',
  ],
  ['x.js', "import _ from 'lodash'; export default 1;", 'no-unused-imports'],
];
const ALLOWED = [
  [
    'ok-a.js',
    'export default (el, x) => { el.innerHTML = ""; el.textContent = x; $("#a").text(x); };',
  ],
  [
    'ok-c.js',
    'export default (el) => { $("#a").html("<b>a</b>").append($("<p>")); $("#a").append(document.createElement("p")); el.append(el.a); el.insertAdjacentHTML("beforeend", "<b>a</b>"); $("#a").append($("#b").clone()); };',
  ],
  [
    'ok-d.js',
    "import { html, sanitizeHtml } from './safeHtml'; export default (x) => { $('#a').html(html`<b>${x}</b>`); $('#a').html(sanitizeHtml(x)); };",
  ],
  ['ok-b.stories.jsx', "import 'storybook/actions';"],
  [
    'ok-f.jsx',
    "import React, { Component } from 'react'; const none = []; export function A({ b = none, c = 1 }) { return <p>{b}{c}</p>; } export class B extends Component {} B.defaultProps = { b: [] };",
  ],
  [
    'ok-e.jsx',
    "import './a.css'; import React, { useState as state } from 'react'; import * as UI from './ui'; import { Button } from './ui'; import A from './A'; export { A }; export default function B() { return <UI.Label a={state()}><Button /><React.Fragment /></UI.Label>; }",
  ],
];

const root = import.meta.dirname;
let dir;
let found;

beforeAll(() => {
  // Inside the project, so that the settings for its paths count.
  dir = mkdtempSync(path.join(root, 'assets/js/.oxlint-test-'));
  [...CASES, ...ALLOWED].forEach(([name, code]) =>
    writeFileSync(path.join(dir, name), `${code}\n`)
  );
  let output;
  try {
    output = execFileSync(
      path.join(root, 'node_modules/.bin/oxlint'),
      ['--format', 'json', dir],
      { cwd: root, encoding: 'utf8' }
    );
  } catch (error) {
    output = error.stdout;
  }
  found = JSON.parse(output).diagnostics.map(
    ({ filename, code, severity }) => ({
      file: path.basename(filename),
      code,
      severity,
    })
  );
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('the lint rules', () => {
  it.each(CASES)('find the problem in %s: %s', (file, code, rule) => {
    expect(found).toContainEqual({
      file,
      code: expect.stringContaining(rule),
      severity: 'error',
    });
  });

  it.each(ALLOWED)('accept %s: %s', (file) => {
    expect(found.filter((problem) => problem.file === file)).toEqual([]);
  });
});
