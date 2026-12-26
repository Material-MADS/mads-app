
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
    // Such a name throws only when its line runs, so nobody notices.
    'no-undef': 'error',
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
    // Workspaces and data sources come from other users, so a value put into
    // HTML must be escaped or sanitized (componentSupport/safeHtml.js).
    'no-restricted-syntax': [
      'error',
      ...[
        "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        "AssignmentExpression[left.property.name='innerHTML'][right.type!='Literal']",
        'CallExpression[callee.property.name=/^(html|append|prepend|after|before)$/] > TemplateLiteral[expressions.length>0]',
        'CallExpression[callee.property.name=/^(html|append|prepend|after|before)$/] > BinaryExpression',
        "NewExpression[callee.property.name='HTMLTemplateFormatter'][arguments.length>0]",
        "NewExpression[callee.property.name='HoverTool'] Property[key.name='tooltips'] > :matches(Literal, TemplateLiteral, BinaryExpression).value",
      ].map((selector) => ({
        selector,
        message: 'Show values as text, or use the helpers in componentSupport/safeHtml.js.',
      })),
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
    $: false,
  },
  plugins: ['babel', 'react', 'react-hooks'],
  overrides: [
    {
      files: ['**/*.stories.js', '**/*.stories.jsx', '.storybook/**'],
      globals: { module: false },
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
};
