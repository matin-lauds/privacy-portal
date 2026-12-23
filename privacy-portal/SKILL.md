---
name: privacy-portal
description: Implement or review a first-party privacy center with personal data exports, verified permanent account deletion, login activity, versioned legal documents, consent receipts, and restricted staff workflows.
---

# Privacy portal

Use this skill when implementing a privacy center for an application that has its own accounts, authenticated sessions and data store. Keep the application's own branding, providers, data model, and policy requirements. Do not import data or credentials from another project.

## Workflow

1. Inspect the host's session verification, tables, object storage, identity providers, background processing, logs, UI components, legal-document editor and existing deletion/export paths. Inventory data owned by a user and third-party processors; define retention, export scope and any exceptions with the operator.
2. Build separate user flows: viewing privacy settings and login history, requesting an export and downloading it, and confirming permanent deletion. A data export is not deletion; a signed URL is not authentication. Derive the actor from a verified server session, not the body or route.
3. Reuse the host's existing step-up authentication, with purpose-bound server-side proof and configurable freshness. For credentials or email confirmation, limit issuance and verification attempts, store hashes only, and consume the one-use challenge atomically. Never treat a frontend checkbox, local storage value, or email link alone as sufficient authorization.
4. For export, implement a durable request state, owner-scoped reads, explicit completeness checks, private object storage and bounded signed download lifetimes. Keep generation status and any optional review decision separate. If review is required, define authorization and escalation; do not invent a discretionary barrier to access rights. Clean up expired exports and retry recoverable failures.
5. For deletion, show an unambiguous permanent confirmation, verify current owner and fresh purpose-bound proof, then execute an idempotent deletion plan covering data, storage, sessions and external grants where applicable. Distinguish confirmed actions from failures and configured retention exceptions. Do not claim external authorization was revoked unless the provider confirms it. Send a minimal confirmation only when appropriate.
6. Present authenticated, owner-scoped login activity with pagination and retention. Use server-derived, privacy-minimized device/browser labels. Do not expose staff notes, raw tokens or an unrelated user's logs.
7. Support public read-only policy documents and protected admin publishing with revision conflict detection, safe rendering and an auditable change history. Record consent against the exact version presented. Policy updates do not silently manufacture consent.
8. Test as at least two synthetic users and a restricted admin. Confirm cross-user denial, expired links, concurrent requests, replay prevention, failed jobs, partial deletion recovery and safe document rendering.

## Included references

- [Workflow](references/workflow.md): request-state, verification, export, deletion and login boundaries.
- [Integration](references/integration.md): adapter contracts, storage, policy management and UI.
- [Acceptance](references/acceptance.md): security and regression checks.
- [Helpers](assets/privacy-policy.mjs): portable policy functions. These do not connect to a provider, sign URLs, verify actual sessions, persist records, or delete anything by themselves.

Use a configurable identity, storage and mail adapter rather than copying another application's deployment. Confirm applicable legal requirements with the application operator; this skill is engineering guidance, not a certification of legal compliance.
