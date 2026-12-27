# Privacy Portal

[简体中文](README.md) · **English**

Design and integrate a privacy center for data exports, account deletion, login history, third-party grants and versioned policies. Five pure Node.js functions evaluate download eligibility, check recent verification proofs and filter login events for the signed-in owner.

[Policy module](privacy-portal/assets/privacy-policy.mjs) · [Workflows](privacy-portal/references/workflow.md) · [API and record contracts](privacy-portal/references/integration.md) · [Acceptance checklist](privacy-portal/references/acceptance.md)

> The application supplies authentication, authorization, private storage, URL signing, jobs and database transactions. The functions evaluate trusted records without downloading files, deleting accounts, consuming proofs or sending email.

## Evaluate two download requests

Use Node.js 20 or newer. The ES module has no third-party runtime dependencies. Install it in an application or run the example directly from this repository’s root.

```sh
npm install github:matin-lauds/privacy-portal
```

Save the following as `demo.mjs` and run `node demo.mjs`. The account, session, job and time are synthetic. In a real application, obtain these values from a verified session and protected server records.

```js
import {
  exportObjectKey, exportDownloadDecision, deletionIntentAllowed
} from 'privacy-portal'

const nowMs = 1_900_000_000_000
const actor = { userId: 'demo_user', sessionId: 'demo_session' }
const job = {
  userId: actor.userId, id: 'export_1',
  state: 'ready', review: 'approved',
  objectKey: exportObjectKey(actor.userId, 'export_1'),
  expiresAtMs: nowMs + 2600
}
const request = { actor, job, nowMs, reviewRequired: true }
const decision = exportDownloadDecision(request)
console.log(decision.ok, decision.objectKey, decision.ttlSeconds)
console.log(exportDownloadDecision({ ...request, nowMs: nowMs + 2000 }).code)

const proof = {
  ...actor, purpose: 'delete-account', consumed: false,
  verifiedAtMs: nowMs - 1000, expiresAtMs: nowMs + 60000
}
const intent = { actor, confirmed: true, proof, nowMs }
console.log(deletionIntentAllowed(intent))
console.log(deletionIntentAllowed({ ...intent, proof: { ...proof, consumed: true } }))
```

```text
true demo_user/export_1.json 2
expired
true
false
```

With 2.6 seconds of file lifetime remaining, the decision allows a two-second link. Two seconds later, only 0.6 seconds remain and the request is denied. The last two calls compare an unused deletion proof with a consumed one. The function leaves the original proof untouched.

## Export and download decisions

Keep generation and review in separate fields. A job progresses from `queued` to `processing`, then `ready` or `failed`. The application marks expired artifacts as `expired`. When review applies, record `pending`, `approved` or `rejected` independently. A generated file may still be awaiting approval.

`exportObjectKey(subjectId, requestId)` builds `subjectId/requestId.json`. Each component accepts 1–128 ASCII letters, digits, underscores or hyphens. Invalid components throw `TypeError`. The following table shows the order of checks in `exportDownloadDecision`. Denials return `{ ok: false, code }`.

| Result | Condition |
| --- | --- |
| `not_found` | Missing job, invalid identity or ID, or another owner’s job. A shared response avoids exposing another account’s requests. |
| `review_required` | The server enables `reviewRequired` and approval is missing. The default is false. |
| `not_ready` | State differs from `ready` or the object key does not match the owner and request ID. |
| `invalid_expiry` | Invalid clock, expiration or link limit. Timestamps use milliseconds. `maxSeconds` takes a positive integer in seconds. |
| `expired` | The file has expired or has less than one full second left. |
| `ok: true` | Sign only the returned `objectKey`. The shorter of the remaining whole seconds and `maxSeconds` determines `ttlSeconds`. The default cap is 900 seconds. |

Verify ownership and use an idempotency key when creating a job. Workers should query an explicit inventory, excluding secrets, recovery codes and other accounts’ data. Fail the job if a required dataset cannot be read. Mark it ready only after private storage succeeds. Recheck the session and any required recent proof before download, then schedule cleanup of expired objects.

## Account deletion and verification

1. **Explain the scope.** Describe irreversibility, pending exports and retention exceptions. `deletionIntentAllowed` requires `confirmed === true`. The string `"true"` fails.
2. **Check the proof.** `isRecentProof` checks account, session and purpose. Deletion requires `delete-account` and `consumed === false`. The verification time cannot be in the future and must be at most 300,000 milliseconds old by default. Expiration must be strictly later than the current time.
3. **Consume atomically.** Recheck and consume the unused proof in a server-side transaction and create a traceable, retryable cleanup job. A successful predicate alone cannot prevent concurrent reuse.
4. **Execute and report.** Revoke sessions, prevent new writes, resolve work in progress and delete or anonymize records under the applicable policy. Report third-party grant revocation separately as successful, failed or unavailable.

## Login history and policy versions

- `visibleLoginEvents` filters to the owner’s valid events within the retention window, excludes future records and sorts newest first. Defaults are seven days and 50 entries. Supported limits are 1–365 days and 1–100 entries. Results contain only time, event kind, provider, device and browser labels. Escape labels on display and enforce ownership and pagination in the database.
- The workflow guide covers policy publication and consent receipts. Check publisher permissions and revisions before publishing, expose effective content, and record the versions actually shown along with verified identity and server time. The application must assess its own retention and compliance requirements.

## Install the Agent Skill

From the target project's root, copy the inner directory containing [SKILL.md](privacy-portal/SKILL.md), its assets and references. For user-wide use, place the same directory in `~/.agents/skills/`. Other compatible assistants can import that directory directly.

```bash
git clone https://github.com/matin-lauds/privacy-portal.git
mkdir -p .agents/skills
cp -R privacy-portal/privacy-portal .agents/skills/
```

<details>
<summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/matin-lauds/privacy-portal.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse privacy-portal/privacy-portal .agents/skills/
```

</details>

Try this request in Codex.

> $privacy-portal Design export and deletion workflows around our existing sessions and database. Test cross-account requests, expiring links and repeated proof use.

## Verification

```sh
git clone https://github.com/matin-lauds/privacy-portal.git
cd privacy-portal
npm test
```

[Six unit tests](privacy-portal/assets/privacy-policy.test.mjs) cover object keys, proof bindings and freshness, download ownership and expiry, review state, deletion confirmation and event filtering. Separately test concurrent proof consumption, storage signing, job retries and external revocation failures. The suite exercises policy decisions using synthetic data.

## License

[MIT](LICENSE). Third-party dependencies retain their respective licenses.
