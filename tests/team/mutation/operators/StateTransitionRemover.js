/**
 * Custom Stryker Mutator: State Transition Removal Operator
 * Name: StateTransitionRemover
 * Mutates state assignments: removes status = "paid" assignments to test state transition verification (BR3).
 */
const { declareFactoryPlugin, PluginKind } = require('@stryker-mutator/api/plugin');

class StateTransitionRemoverMutator {
  constructor() {
    this.name = 'StateTransitionRemover';
  }

  mutate(node, operations) {
    if (
      node.type === 'AssignmentExpression' &&
      node.operator === '=' &&
      node.left &&
      node.left.type === 'MemberExpression' &&
      (node.left.property.name === 'paymentStatus' || node.left.property.name === 'status') &&
      node.right &&
      (node.right.type === 'StringLiteral' || node.right.type === 'Literal') &&
      node.right.value === 'paid'
    ) {
      // Mutate by replacing assignment with a no-op (undefined assignment or comment equivalent)
      const noOpNode = {
        type: 'UnaryExpression',
        operator: 'void',
        argument: {
          type: 'NumericLiteral',
          value: 0
        },
        prefix: true
      };
      return [noOpNode];
    }
    return [];
  }
}

const stateTransitionRemoverPlugin = declareFactoryPlugin(
  PluginKind.Mutator,
  'StateTransitionRemover',
  () => new StateTransitionRemoverMutator()
);

module.exports = {
  strykerPlugins: [stateTransitionRemoverPlugin]
};
