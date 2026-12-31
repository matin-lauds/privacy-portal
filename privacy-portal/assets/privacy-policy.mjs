// Pure policy helpers: pass only server-verified session/record data.
const DAY = 86_400_000;
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const safeId = value => typeof value === 'string' && SAFE_ID.test(value);
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const timestamp = value => Number.isSafeInteger(value) && value >= 0;

export function exportObjectKey(subjectId, requestId) {
  if (!safeId(subjectId) || !safeId(requestId)) throw new TypeError('Invalid object key component');
  return subjectId + '/' + requestId + '.json';
}

export function isRecentProof({ actor, proof, purpose, nowMs = Date.now(), maxAgeMs = 300_000 } = {}) {
  if (!nonblank(actor?.userId) || !nonblank(actor?.sessionId) || !proof || !nonblank(purpose) ||
      !timestamp(nowMs) || !Number.isSafeInteger(maxAgeMs) || maxAgeMs <= 0) return false;
  return proof.userId === actor.userId && proof.sessionId === actor.sessionId && proof.purpose === purpose &&
    timestamp(proof.verifiedAtMs) && proof.verifiedAtMs <= nowMs &&
    nowMs - proof.verifiedAtMs <= maxAgeMs &&
    timestamp(proof.expiresAtMs) && proof.expiresAtMs > nowMs &&
    proof.consumed === false;
}

export function exportDownloadDecision({ actor, job, nowMs = Date.now(), reviewRequired = false, maxSeconds = 900 } = {}) {
  // Do not distinguish missing vs another owner's record.
  if (!actor?.userId || !job || job.userId !== actor.userId || !safeId(job.id) || !safeId(job.userId)) {
    return { ok: false, code: 'not_found' };
  }
  if (typeof reviewRequired !== 'boolean' || (reviewRequired && job.review !== 'approved')) {
    return { ok: false, code: 'review_required' };
  }
  if (job.state !== 'ready' || job.objectKey !== exportObjectKey(job.userId, job.id)) {
    return { ok: false, code: 'not_ready' };
  }
  if (!timestamp(nowMs) || !timestamp(job.expiresAtMs) ||
      !Number.isSafeInteger(maxSeconds) || maxSeconds < 1) return { ok: false, code: 'invalid_expiry' };
  const ttlSeconds = Math.min(maxSeconds, Math.floor((job.expiresAtMs - nowMs) / 1000));
  if (ttlSeconds < 1) return { ok: false, code: 'expired' };
  return { ok: true, objectKey: job.objectKey, ttlSeconds };
}

export function deletionIntentAllowed({ actor, confirmed, proof, nowMs = Date.now(), maxAgeMs = 300_000 } = {}) {
  return confirmed === true && isRecentProof({ actor, proof, purpose: 'delete-account', nowMs, maxAgeMs });
}

export function visibleLoginEvents({ actor, records, nowMs = Date.now(), retentionDays = 7, maxEntries = 50 } = {}) {
  if (!nonblank(actor?.userId) || !Array.isArray(records) || !timestamp(nowMs) ||
      !Number.isSafeInteger(retentionDays) || retentionDays < 1 || retentionDays > 365 ||
      !Number.isSafeInteger(maxEntries) || maxEntries < 1 || maxEntries > 100) return [];
  const cutoff = nowMs - retentionDays * DAY;
  return records.filter(row => row && row.userId === actor.userId &&
      timestamp(row.occurredAtMs) && row.occurredAtMs >= cutoff && row.occurredAtMs <= nowMs)
    .sort((a, b) => b.occurredAtMs - a.occurredAtMs || String(a.id).localeCompare(String(b.id)))
    .slice(0, maxEntries)
    .map(({ occurredAtMs, eventKind, provider, deviceLabel, browserLabel }) => ({
      occurredAtMs,
      eventKind: String(eventKind ?? 'unknown').slice(0, 64),
      provider: String(provider ?? 'unknown').slice(0, 64),
      deviceLabel: String(deviceLabel ?? 'Unknown').slice(0, 128),
      browserLabel: String(browserLabel ?? 'Unknown').slice(0, 128)
    }));
}
