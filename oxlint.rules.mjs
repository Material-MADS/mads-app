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

// React 19 ignores the defaultProps of a function without a message; those of a
// class still work.
const noFunctionDefaultProps = {
  create: (context) => ({
    "AssignmentExpression[left.property.name='defaultProps']"(node) {
      const { object } = node.left;
      let scope = context.sourceCode.getScope(node);
      while (scope && !scope.set.has(object.name)) scope = scope.upper;
      const [definition] = scope?.set.get(object.name).defs ?? [];
      const value = definition?.node.init ?? definition?.node;
      if (!/^Class/.test(value?.type))
        context.report({
          node,
          message:
            'React 19 ignores this; use default values of the parameters.',
        });
    },
  }),
};

export default {
  meta: { name: 'mads' },
  rules: {
    'no-function-default-props': noFunctionDefaultProps,
    'no-unused-imports': noUnusedImports,
  },
};
