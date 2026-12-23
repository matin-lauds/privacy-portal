# Privacy Portal

[English](README.md) · [简体中文](README.zh-CN.md)

A reusable Agent Skill and dependency-free Node.js policy-helper package for building a first-party privacy center. Integrate it into your application's own authentication, data store, private object storage, email delivery and staff authorization systems.

## Features

| Feature | Included guidance |
| --- | --- |
| Personal data export | Durable request states, owner-scoped export, private files, expiry, bounded signed URL and optional independent review |
| Permanent account deletion | Explicit confirmation, recent purpose-bound verification, one-use challenge, idempotent cleanup, session revocation and accurate processor outcomes |
| Login history | Owner-only records, bounded retention and display-safe event projection |
| Legal documents | Public read-only effective versions, protected publishing, revision conflict detection and safe rendering |
| Consent | Receipt for the exact presented document versions, with server-derived account and acceptance time |
| Staff workflows | Explicit permission checks, separate generation and review status, minimal audit and safe retry |

This skill does not include production account data, application secrets, server configuration or a remote identity service. It does not itself prove legal compliance. Adapt the target application's obligations, retention policy, identity security and review process.

## 1. Install the Agent Skill

Clone this repository from the target project and copy the **inner** folder containing `SKILL.md` into its skills directory:

```bash
git clone https://github.com/auraliushale-rgb/privacy-portal.git
mkdir -p .agents/skills
cp -R privacy-portal/privacy-portal .agents/skills/
```

For Windows PowerShell:

```powershell
git clone https://github.com/auraliushale-rgb/privacy-portal.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse privacy-portal/privacy-portal .agents/skills/
```

For user-wide installation, copy the inner folder into `~/.agents/skills/`. In Codex use:

```text
$privacy-portal
```

Example: "Use the privacy-portal skill to build a privacy center using my existing account API, database and design system. Include export, permanent deletion, login history and versioned privacy notices."

Other Agent Skills-compatible assistants can import the same folder using their own supported installation process.

## 2. Use the runtime helpers

Requirements: Node.js 20+, npm, and a trusted server environment.

```bash
npm install github:auraliushale-rgb/privacy-portal
```

```js
import { exportDownloadDecision, deletionIntentAllowed } from 'privacy-portal';

// actor and exportJob are returned by YOUR verified session and database layers.
const decision = exportDownloadDecision({
  actor: verifiedActor,
  job: exportJob,
  reviewRequired: false // server-configured policy
});

if (decision.ok) {
  // Sign only decision.objectKey, expiring in decision.ttlSeconds.
}
```

`exportObjectKey` validates path segments; `exportDownloadDecision` checks ownership, optional review, readiness, canonical object key and expiry. `isRecentProof` checks server-verified user/session/purpose and freshness. `deletionIntentAllowed` checks explicit confirmation and appropriate proof. `visibleLoginEvents` projects bounded owner-visible records.

These are pure functions: no third-party access, token signing, database mutation, storage, session validation, one-use proof consumption, background deletion, or rate limiting is performed. Your server must supply verified state, enforce transactional replay protection and route authorization, and implement actual operations.

## 3. Workflow

1. **Data access:** Authenticate the current account, create one durable export request, assemble only authorized datasets and record completion after private storage succeeds.
2. **Download:** Require ownership and configured verification, sign only the exact validated object, cap signed-link lifetime by file expiry, then clean up expired artifacts.
3. **Deletion:** Ask for explicit confirmation and fresh purpose-bound proof; consume proof once and enqueue an idempotent, auditable cleanup operation. Revoke sessions and processor grants where possible. Do not claim a failed or unavailable provider revocation succeeded.
4. **Security activity:** Read owner-scoped login events, apply configured retention and paginate. Escape bounded display labels.
5. **Legal content:** Publish revisions with staff permission and optimistic compare-and-set, sanitize rendered markup, expose only effective policy versions publicly, and store consent receipts against the actual displayed versions.

## 4. Files and references

- [Skill](privacy-portal/SKILL.md)
- [Workflow design](privacy-portal/references/workflow.md)
- [Integration contracts and example routes](privacy-portal/references/integration.md)
- [Acceptance checklist](privacy-portal/references/acceptance.md)
- [Pure policy helpers](privacy-portal/assets/privacy-policy.mjs)
- [Tests](privacy-portal/assets/privacy-policy.test.mjs)

## 5. Run tests

```bash
npm test
```

The six unit tests exercise path traversal rejection, subject/session/purpose binding, proof freshness, export ownership/expiry and URL caps, generation versus review status, explicit deletion confirmation, and filtered login-history projection. Use synthetic data for all integration testing. The tests do not certify a live service or legal compliance.

## License

[MIT](LICENSE). Third-party libraries in an integrating application remain subject to their own licenses.
