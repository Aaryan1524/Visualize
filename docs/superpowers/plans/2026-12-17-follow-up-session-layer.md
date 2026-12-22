# Follow-Up & Session Layer Implementation Plan

> **For agentic workers:** Execute task-by-task with strict TDD (failing test first, minimal implementation, verify green, commit).

**Goal:** Build the Milestone 4.3 Phase 1 Follow-Up & Session Layer (`visualize.session/1`) across pure contracts, Node SDK, CLI, stateless MCP tools, and the offline dual-view browser player.

**Architecture:** Place all pure schema, validation, delta-history undo/redo, diffing, evidence-impact, and URL hash encoding in `src/contracts/session.mjs` (zero Node dependencies so browser, SDK, CLI, and MCP share identical semantics). Wrap artifact digest verification and catalog/HTML binding in `src/sdk/session.mjs`, expose 4 stateless tools in `src/mcp/tools.mjs`, provide `scripts/session.mjs`, and embed `src/runtime/session-view.mjs` + stripped-on-legacy `// <dual-session>` hooks in `src/runtime/director.mjs` for dual-view exports.

**Tech Stack:** Node 24+ ESM, TypeScript (`tsc --noEmit`), zero new npm dependencies, `node:test`, Puppeteer/Chrome for offline browser QA.

**Spec:** `docs/superpowers/specs/2026-12-17-follow-up-session-layer-design.md`

## Global Constraints
- Legacy v4 no-mode exports (`config.mode === undefined`) MUST remain byte-identical.
- `visualize.session/1` serialized JSON MUST stay <= 48 KiB (fits MCP's 64 KiB `MAX_REQUEST` and 96 KiB response limit).
- Zero lesson code execution in Node SDK, CLI, or MCP; zero local absolute paths in `session.json`.
- All inspection/MCP imports MUST satisfy `scripts/engine-boundaries.test.mjs` (`src/(sdk|mcp|contracts|review|validation|evidence)/`).
- All browser DOM rendering of session text MUST use `textContent` only (never `innerHTML`).

## Review Focus
1. Compact delta history under 32+ sequential edits + repeated undo/redo stays well under 48 KiB and reproduces exact prior states.
2. Stale `baseRevision` (`CONFLICT`), stale `htmlSha256` (`STALE_ARTIFACT`), unbound browser sessions (`UNBOUND_SESSION`), and tampered `sceneId` are rejected loudly.
3. Prototype-pollution keys (`__proto__`, `constructor`, `prototype`), out-of-range/off-grid controls, >2 callouts, and XSS payloads in notes/copy are safely rejected or rendered inert.
4. Overlay variants with `baseVariant` respect `step.variant` constraints, evaluate `simModel(defaults, baseVariant, 0)` accurately, and flag only claims relevant to `baseVariant` (not other built-in variants).
5. Edited step captions suppress stale pre-recorded voice playback and display the unreviewed `Draft edit` indicator without breaking laptop layouts across 1440×900, 1280×800, 1280×720, and 1100×760.

---

### Task 1: Core Session Contract (`src/contracts/session.mjs`)
- **Create:** `src/contracts/session.mjs`, `src/contracts/session.test.mjs`
- **Produces:** `SESSION_SCHEMA`, `MAX_SESSION_BYTES`, `SessionError`, `createSessionState`, `validateSession`, `applySessionEdit`, `undoSessionEdit`, `redoSessionEdit`, `diffSessions`, `computeSessionImpact`, `encodeSessionHash`, `decodeSessionHash`, `knownFocusEntities`, `resolveEffectiveParams`.
- **Steps:** Write failing unit tests covering schema validation, all 7 ops, `baseRevision` conflicts, dry-run immutability, 32-entry compact delta undo/redo, 48 KiB cap, `affectedClaims`, and URL hash round-trip -> implement `src/contracts/session.mjs` -> verify green -> commit.

### Task 2: `sessionVersion: 1` Metadata & Node SDK (`src/sdk/session.mjs`)
- **Modify:** `src/contracts/studio.mjs`, `src/sdk/lesson.mjs`, `src/sdk/index.mjs` (and update `src/studio/director.test.mjs` if config snapshot checks exact keys on dual-view)
- **Create:** `src/sdk/session.mjs`, `src/sdk/session.test.mjs`
- **Produces:** `createSession`, `bindSession`, `editSession`, `undoSession`, `inspectSessionImpact`, `resolveSessionLink`.
- **Steps:** Write failing SDK tests covering catalog & raw-HTML sessions, legacy no-mode lessons (`linkSupport: "step-only"`), pre-session dual-view (`"controls-only"`), new dual-view (`"full"`), `bindSession` browser-to-agent handoff, and `STALE_ARTIFACT`/`UNBOUND_SESSION` -> implement -> verify green -> commit.

### Task 3: CLI (`scripts/session.mjs`) & MCP Tools (`src/mcp/tools.mjs`)
- **Create:** `scripts/session.mjs`, `scripts/session.test.mjs`
- **Modify:** `src/mcp/tools.mjs`, `src/mcp/server.test.mjs`
- **Steps:** Write failing CLI + MCP JSON-RPC tests (including boundary test `scripts/engine-boundaries.test.mjs` and 64 KiB/96 KiB limits) -> implement `scripts/session.mjs` and the 4 MCP tools (`create_session`, `edit_session`, `undo_session`, `inspect_session_impact`) -> verify green -> commit.

### Task 4: Offline Browser Compare & Session UI (`src/runtime/session-view.mjs`)
- **Modify:** `src/runtime/director.mjs` (gated `// <dual-session>` block), `src/compiler/studio-page.mjs`, `src/studio/presentation.css`
- **Create:** `src/runtime/session-view.mjs`
- **Steps:** Add gated `// <dual-session>` hooks (`evalSim`, `setSessionOverlays`, `setFocusEntity`) stripped on `!config.mode` -> implement `session-view.mjs` Compare dialog, live baseline-vs-current tables, focus inspector, undo/redo, overlay variants/copy, Save/Load JSON, and hash hydration -> verify legacy no-mode byte-identity and `director.test.mjs` -> commit.

### Task 5: Offline Browser QA (`scripts/check-session.mjs`) & Docs (`AGENTS.md`, `docs/MCP.md`, `package.json`)
- **Create:** `scripts/check-session.mjs`
- **Modify:** `package.json`, `AGENTS.md`, `docs/MCP.md`
- **Steps:** Build and run `scripts/check-session.mjs` in headless Chrome across `turbofan-studio`, `lru-studio`, and `schwarzschild` (4 laptop viewports + live baseline deltas + focus + undo/redo + overlay stale-audio suppression + XSS negative control + tampered `sceneId` rejection + URL resume) -> update docs -> commit.

### Task 6: Final Full Verification
- Run `node --test`, `tsc --noEmit`, `scripts/engine-boundaries.test.mjs`, `scripts/check-reproducible.mjs`, `scripts/build-site.mjs --check`, `check-studio`, `check-codebase`, and `check-session`.
