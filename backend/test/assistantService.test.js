import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRuleIntent } from '../src/services/assistantService.js';
import { validateAndAnalyzeGraph } from '../src/engine/streamCompiler.js';

test('parseRuleIntent generates a valid React Flow graph compilable by streamCompiler', () => {
  const draft = parseRuleIntent(
    'Create a rule when boiler-04 temperature > 95 with moving average send webhook',
    [{ deviceId: 'boiler-04' }]
  );

  assert.ok(draft);
  assert.equal(draft.graph.nodes.length, 4);
  assert.equal(draft.graph.nodes[0].data.deviceId, 'boiler-04');
  assert.equal(draft.graph.nodes[0].data.metric, 'temperature');
  assert.equal(draft.graph.nodes[1].type, 'movingAverage');
  assert.equal(draft.graph.nodes[2].data.thresholdValue, 95);
  assert.equal(draft.graph.nodes[3].type, 'webhookAction');

  const analysis = validateAndAnalyzeGraph(draft.graph);
  assert.equal(analysis.sourceNodes.length, 1);
  assert.equal(analysis.connectedActions.length, 1);
});

test('parseRuleIntent returns null for non-rule informational questions', () => {
  const draft = parseRuleIntent('What is the plant status right now?');
  assert.equal(draft, null);
});
