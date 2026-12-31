// Rules of this project for oxlint (see "jsPlugins" in .oxlintrc.json).

// oxlint's no-unused-vars cannot report the imports alone, and skips the name
// "_" that lodash often gets.
const noUnusedImports = {
  create: (context) => ({
    ImportDeclaration(node) {
      context.sourceCode
        .getDeclaredVariables(node)
        .filter(({ references }) => references.length === 0)
        .forEach(({ name, identifiers }) =>
          context.report({
            node: identifiers[0],
            message: `'${name}' is imported but never used.`,
          })
        );
    },
  }),
};

export default {
  meta: { name: 'mads' },
  rules: { 'no-unused-imports': noUnusedImports },
};
