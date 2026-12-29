import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import autoprefixer from 'autoprefixer';

// Old CSS in DataTables 1.x and Semantic UI that browsers ignore but the CSS
// minifier cannot parse: IE 7 hacks such as `*cursor: hand`, and selectors
// that go on after a pseudo-element (`:after .header`). With error recovery
// the minifier drops more than the bad part (the whole rule up to a hack), so
// remove exactly what browsers ignore before minifying.
const afterPseudoElement = /::?(before|after)(\s+[^\s]|[.#[])/;
const dropIgnoredCss = () => ({
  postcssPlugin: 'drop-ignored-css',
  Declaration(decl) {
    if (decl.raws.before?.endsWith('*')) decl.remove();
  },
  Rule(rule) {
    // Browsers drop the whole rule when one selector in it is invalid.
    if (rule.selectors.some((s) => afterPseudoElement.test(s))) rule.remove();
  },
});
dropIgnoredCss.postcss = true;

const root = path.dirname(fileURLToPath(import.meta.url));

// Vite writes the licenses of the bundled npm packages into this file, which
// the "More" page links to. Add the notices that Vite cannot find, and stop
// the build when a package without a license text is not among them.
const licenseFile = 'third-party-licenses.txt';
const handWrittenLicenses = path.join(
  root,
  'assets/vendors/third-party-licenses.md'
);
const completeLicenses = () => ({
  name: 'complete-licenses',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_options, bundle) {
      const asset = bundle[licenseFile];
      if (!asset) this.error(`Vite did not write ${licenseFile}`);
      const notices = readFileSync(handWrittenLicenses, 'utf8');
      const listed = new Set(
        [...notices.matchAll(/^- ([^\s:]+)/gm)].map(([, name]) => name)
      );
      const missing = [
        ...String(asset.source).matchAll(
          /^## (\S+) - \d.*\n+(?=## \S+ - \d|$(?![^]))/gm
        ),
      ]
        .map(([, name]) => name)
        .filter((name) => !listed.has(name));
      if (missing.length) {
        this.error(
          `No license text for ${missing.join(', ')}: add it to ${handWrittenLicenses}`
        );
      }
      asset.source = `${asset.source}\n${notices}`;
    },
  },
});

// Read from .env as Django does (madsapp/settings/local_base.py).
const devServerPort = Number(
  loadEnv('', root, 'DEV_SERVER_').DEV_SERVER_PORT || 3000
);

// Django serves the build from assets/bundles (STATICFILES_DIRS is assets)
// and finds the files through the manifest (django-vite). The dev server
// uses the same base, so django-vite's dev mode URLs match.
export default defineConfig({
  base: '/static/bundles/',
  plugins: [react(), completeLicenses()],
  define: {
    // Some CommonJS packages (has-bigints, through deep-equal) read Node's
    // global object; webpack 5 supplied it.
    global: 'globalThis',
  },
  resolve: {
    alias: {
      // pandas-js imports Babel 6's runtime under its old name.
      'babel-runtime': '@babel/runtime',
    },
  },
  css: {
    postcss: {
      plugins: [dropIgnoredCss(), autoprefixer()],
    },
  },
  build: {
    outDir: 'assets/bundles',
    emptyOutDir: true,
    manifest: 'manifest.json',
    license: { fileName: licenseFile },
    rolldownOptions: {
      input: {
        // Every page except the workspace pages.
        common: path.resolve(root, 'assets/js/common-index.js'),
        // The workspace pages (the analysis app).
        main: path.resolve(root, 'assets/js/index.js'),
      },
    },
  },
  server: {
    port: devServerPort,
    // The pages come from Django, so asset URLs (fonts, images) must name the
    // dev server.
    origin: `http://localhost:${devServerPort}`,
    watch: {
      // The browser test reports are HTML; a change there would reload pages.
      ignored: ['**/e2e/**'],
    },
  },
});
