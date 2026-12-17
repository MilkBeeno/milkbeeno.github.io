const { test } = require('node:test');
const assert = require('node:assert/strict');
const { moderate, parseSubmission } = require('../scripts/moderate.cjs');
const submission = { action: 'create', title: '待审核文章', html: '<p>正文</p>' };
function event(data = submission, actor = 'MilkBeeno', command = '/publish') {
  return { action: 'created', repository: { owner: { login: 'MilkBeeno' } }, sender: { login: actor }, comment: { body: command }, issue: { number: 42, user: { login: 'visitor' }, body: '<!-- milkbeeno-submission:v1 -->\n```json\n' + JSON.stringify(data) + '\n```' } };
}
test('a visitor cannot approve their own submission', () => assert.throws(() => moderate(event(submission, 'visitor'), []), /owner/));
test('rejection never adds articles', () => assert.deepEqual(moderate(event(submission, 'MilkBeeno', '/reject'), []).records, []));
test('approval creates a stable, shareable ID and is idempotent', () => {
  const first = moderate(event(), []); assert.equal(first.records[0].id, 'issue-42');
  assert.equal(moderate(event(), first.records).changed, false);
});
test('updates require a new owner approval and preserve original date', () => {
  const original = moderate(event(), []).records;
  const edit = event({ action: 'update', id: 'issue-42', title: '修订', html: '<p>修订内容</p>' });
  const next = moderate(edit, original).records;
  assert.equal(next[0].title, '修订'); assert.equal(next[0].time, original[0].time); assert.equal(original[0].title, '待审核文章');
});
test('only approved deletion removes its target', () => {
  const original = [{ id: 'blue', title: '保留' }, { id: 'mist' }];
  assert.deepEqual(moderate(event({ action: 'delete', id: 'mist' }), original).records, [original[0]]);
});
test('malformed payloads, path IDs and oversized articles are rejected', () => {
  assert.throws(() => parseSubmission('ordinary issue'));
  assert.throws(() => moderate(event({ action: 'delete', id: '../index.html' }), []));
  assert.throws(() => moderate(event({ ...submission, html: 'x'.repeat(60001) }), []));
});
test('only created issue comments can publish; PR comments cannot', () => {
  const edited = event(); edited.action = 'edited'; assert.throws(() => moderate(edited, []));
  const pr = event(); pr.issue.pull_request = {}; assert.throws(() => moderate(pr, []));
});
