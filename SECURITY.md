# Security Policy

## Reporting a vulnerability

Please do not open a public issue. Report it privately through GitHub: **Security → Report a vulnerability** on this repository. Include steps to reproduce and what an attacker could do.

We aim to reply within 7 days and to fix confirmed issues before disclosing them.

## In scope

- Authentication and session handling (Better Auth, `lib/session.ts`)
- Encryption of saved API keys (`lib/crypto.ts`)
- Access control on runs, screenshots and interviews (every read is scoped to its owner)
- The ghost safety fences (`lib/agent/safety.ts`): origin allowlist, blocked irreversible actions, refusal of card and ID numbers, prompt-injection fencing
- Open redirects after sign-in (`lib/safe-next.ts`)

## Out of scope

- Usability findings that Haunt reports about sites you point it at
- Problems that need an already-compromised server or `.env`
