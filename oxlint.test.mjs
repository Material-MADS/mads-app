import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The rules in .oxlintrc.json that protect the users run through a part of
// oxlint that is still alpha (JS plugins). Make sure that they find what they
// are for, also after an update.
const CASES = [
  // Text of other users that would act as HTML
  [
    "a.jsx",
    "export default (x) => <p dangerouslySetInnerHTML={{ __html: x }} />;",
    "no-restricted-syntax",
  ],
  [
    "b.js",
    "export default (el, x) => { el.innerHTML = x; };",
    "no-restricted-syntax",
  ],
  [
    "c.js",
    'export default (x) => $("#a").html(`<b>${x}</b>`);',
    "no-restricted-syntax",
  ],
  [
    "d.js",
    'export default (x) => $("#a").append("<b>" + x);',
    "no-restricted-syntax",
  ],
  [
    "e.js",
    "export default (B, x) => new B.HTMLTemplateFormatter({ template: x });",
    "no-restricted-syntax",
  ],
  [
    "f.js",
    'export default (B) => new B.HoverTool({ tooltips: "<b>@a</b>" });',
    "no-restricted-syntax",
  ],
  // Tools that must not end up in the app
  ["g.js", "import '@storybook/react';", "no-restricted-imports"],
  ["h.js", "import 'postcss-x';", "no-restricted-imports"],
  ["i.js", "export default () => missing();", "no-undef"],
  ["j.jsx", "export default () => <Missing />;", "jsx-no-undef"],
  [
    "k.jsx",
    "import { useRef } from 'react'; export default (a) => { if (a) useRef(); };",
    "rules-of-hooks",
  ],
];
const ALLOWED = [
  [
    "ok-a.js",
    'export default (el, x) => { el.innerHTML = ""; el.textContent = x; $("#a").text(x); };',
  ],
  ["ok-b.stories.jsx", "import '@storybook/react'; module.hot.accept();"],
];

const root = import.meta.dirname;
let dir;
let found;

beforeAll(() => {
  // Inside the project, so that the settings for its paths count.
  dir = mkdtempSync(path.join(root, "assets/js/.oxlint-test-"));
  [...CASES, ...ALLOWED].forEach(([name, code]) =>
    writeFileSync(path.join(dir, name), `${code}\n`)
  );
  let output;
  try {
    output = execFileSync(
      path.join(root, "node_modules/.bin/oxlint"),
      ["--format", "json", dir],
      { cwd: root, encoding: "utf8" }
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

describe("the lint rules", () => {
  it.each(CASES)("find the problem in %s: %s", (file, code, rule) => {
    expect(found).toContainEqual({
      file,
      code: expect.stringContaining(rule),
      severity: "error",
    });
  });

  it.each(ALLOWED)("accept %s: %s", (file) => {
    expect(found.filter((problem) => problem.file === file)).toEqual([]);
  });
});
