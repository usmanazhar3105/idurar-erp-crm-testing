/**
 * Custom Stryker Mutator: BR1 Boundary Flip Operator
 * Name: GreaterThanToGreaterThanOrEqual
 * Mutates (x > 0) to (x >= 0) to test strict positivity boundary verification (BR1).
 */
const { declareFactoryPlugin, PluginKind } = require('@stryker-mutator/api/plugin');

class BoundaryFlipMutator {
  constructor() {
    this.name = 'GreaterThanToGreaterThanOrEqual';
  }

  mutate(node, operations) {
    if (
      node.type === 'BinaryExpression' &&
      node.operator === '>' &&
      node.right &&
      node.right.type === 'NumericLiteral' &&
      node.right.value === 0
    ) {
      const mutatedNode = {
        ...node,
        operator: '>='
      };
      return [mutatedNode];
    }
    return [];
  }
}

const boundaryFlipPlugin = declareFactoryPlugin(
  PluginKind.Mutator,
  'GreaterThanToGreaterThanOrEqual',
  () => new BoundaryFlipMutator()
);

module.exports = {
  strykerPlugins: [boundaryFlipPlugin]
};
