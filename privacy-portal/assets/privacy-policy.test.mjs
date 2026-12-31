import test from 'node:test';
import assert from 'node:assert/strict';
import { exportObjectKey, isRecentProof, exportDownloadDecision, deletionIntentAllowed, visibleLoginEvents } from './privacy-policy.mjs';

const now = 1_900_000_000_000;
const actor = { userId: 'user_a', sessionId: 'session_a' };
const proof = { userId: 'user_a', sessionId: 'session_a', purpose: 'delete-account', verifiedAtMs: now - 1000, expiresAtMs: now + 1000, consumed: false };
const job = { id: 'request_a', userId: 'user_a', state: 'ready', objectKey: 'user_a/request_a.json', expiresAtMs: now + 1800000, review: 'approved' };

test('safe object keys reject traversal', () => {
  assert.equal(exportObjectKey('user_a', 'req-a'), 'user_a/req-a.json');
  assert.throws(() => exportObjectKey('user_a', '../foreign'));
  assert.throws(() => exportObjectKey('user/b', 'req-a'));
});

test('one-use proof requires correct trusted identity, purpose and freshness', () => {
  assert.equal(isRecentProof({ actor, proof, purpose: 'delete-account', nowMs: now }), true);
  for (const bad of [
    { ...proof, userId: 'other' }, { ...proof, sessionId: 'other' }, { ...proof, purpose: 'export' },
    { ...proof, verifiedAtMs: now + 1 }, { ...proof, verifiedAtMs: now - 300001 },
    { ...proof, expiresAtMs: now }, { ...proof, consumed: true }, { ...proof, verifiedAtMs: NaN }
  ]) assert.equal(isRecentProof({ actor, proof: bad, purpose: 'delete-account', nowMs: now }), false);
});

test('export signing is owner-bound and limited by expiry', () => {
  assert.deepEqual(exportDownloadDecision({ actor, job, nowMs: now }), { ok: true, objectKey: job.objectKey, ttlSeconds: 900 });
  assert.equal(exportDownloadDecision({ actor, job: { ...job, expiresAtMs: now + 2600 }, nowMs: now }).ttlSeconds, 2);
  assert.equal(exportDownloadDecision({ actor, job: { ...job, userId: 'user_b' }, nowMs: now }).code, 'not_found');
  assert.equal(exportDownloadDecision({ actor, job: { ...job, objectKey: 'user_b/request_a.json' }, nowMs: now }).code, 'not_ready');
  assert.equal(exportDownloadDecision({ actor, job: { ...job, expiresAtMs: now + 999 }, nowMs: now }).code, 'expired');
});

test('generation status and optional review remain separate', () => {
  assert.equal(exportDownloadDecision({ actor, job: { ...job, review: 'pending' }, reviewRequired: true, nowMs: now }).code, 'review_required');
  assert.equal(exportDownloadDecision({ actor, job: { ...job, review: 'pending' }, reviewRequired: false, nowMs: now }).ok, true);
  assert.equal(exportDownloadDecision({ actor, job: { ...job, state: 'processing' }, nowMs: now }).code, 'not_ready');
});
test('invalid review configuration or invalid clock cannot authorize signing', () => {
  for (const reviewRequired of [null, 0, '', 'false']) {
    assert.equal(exportDownloadDecision({ actor, job: { ...job, review: 'pending' }, nowMs: now, reviewRequired }).code, 'review_required');
  }
  assert.equal(exportDownloadDecision({ actor, job, nowMs: -1 }).code, 'invalid_expiry');
});
test('blank identifiers, non-strings and invalid proof times cannot authorize deletion', () => {
  for (const bad of [{ userId: '  ' }, { sessionId: true }, { sessionId: '\t' }]) {
    assert.equal(deletionIntentAllowed({ actor: { ...actor, ...bad }, confirmed: true,
      proof: { ...proof, ...bad }, nowMs: now }), false);
  }
  assert.equal(deletionIntentAllowed({ actor, confirmed: true, proof: { ...proof, verifiedAtMs: -1 }, nowMs: 0 }), false);
});

test('permanent deletion needs explicit confirmation and recent proof', () => {
  assert.equal(deletionIntentAllowed({ actor, confirmed: true, proof, nowMs: now }), true);
  assert.equal(deletionIntentAllowed({ actor, confirmed: 'true', proof, nowMs: now }), false);
  assert.equal(deletionIntentAllowed({ actor, confirmed: true, proof: { ...proof, consumed: true }, nowMs: now }), false);
});

test('login projection enforces own records, retention, bounded safe fields', () => {
  const records = [
    { userId: 'user_a', occurredAtMs: now - 100, id: 'a', eventKind: 'sign-in', deviceLabel: 'x'.repeat(200), token: 'unsupported' },
    { userId: 'user_b', occurredAtMs: now - 1, id: 'b' },
    { userId: 'user_a', occurredAtMs: now - 8 * 86400000, id: 'old' },
    { userId: 'user_a', occurredAtMs: now + 1, id: 'future' }
  ];
  const entries = visibleLoginEvents({ actor, records, nowMs: now });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].deviceLabel.length, 128);
  assert.equal(Object.hasOwn(entries[0], 'token'), false);
});
