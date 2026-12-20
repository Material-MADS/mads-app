
module.exports = {
  parser: 'babel-eslint',
  extends: [
    // 'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    // Turn off the rules that Prettier handles; Prettier itself runs
    // separately (pnpm format:check), which is much faster than running it
    // inside eslint.
    'prettier',
  ],
  rules: {
    'jsx-a11y/': 0,
    'react/jsx-filename-extension': 0,
    // 'import/no-extraneous-dependencies': [
    //   'error',
    //   {
    //     devDependencies: ['**/*.spec.js', '**/*.stories.js', '**/*.config.js'],
    //     peerDependencies: false,
    //   },
    // ],
    // Development and build tools must not end up in the app bundle.
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@storybook/*'],
            message: 'Import Storybook only in *.stories.js files.',
          },
          {
            group: ['postcss', 'postcss-*'],
            message: 'postcss is a build tool; the app must not import it.',
          },
        ],
      },
    ],
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  },
  env: {
    es6: true,
    browser: true,
    jest: true,
  },
  settings: {
    'import/resolver': {
      node: { extensions: ['.js', '.jsx'] },
    },
    // The @vendors alias is set in vite.config.mjs.
    'import/core-modules': [
      '@vendors/chem-doodle/ChemDoodleWeb',
      '@vendors/chem-doodle/ChemDoodleWeb.css',
    ],
  },
  globals: {
    Urls: false,
    coreapi: false,
    $: false,
  },
  plugins: ['babel', 'react', 'react-hooks'],
  overrides: [
    {
      files: ['**/*.stories.js', '**/*.stories.jsx', '.storybook/**'],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
};
