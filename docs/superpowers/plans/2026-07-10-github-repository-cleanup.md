# GitHub Repository Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a clean, documented, screenshot-rich GitHub repository without changing application behavior.

**Architecture:** Runtime code and browser assets remain in their existing root, `src/`, and `public/` locations. Supporting research and curated screenshots live under `docs/`; disposable output and the standalone demo project remain ignored.

**Tech Stack:** Node.js, Express, vanilla HTML/CSS/JavaScript, Node test runner, Playwright-compatible browser control, Markdown.

## Global Constraints

- Preserve both favicon files referenced by `public/index.html`.
- Do not expose `.env`, API keys, cached audio, browser state, logs, or `demo-video/`.
- Do not alter narration or story behavior.
- Use the user-supplied analytics screenshot and fresh captures of the dashboard and story text.

---

### Task 1: Organize documentation and ignored files

**Files:**
- Modify: `.gitignore`
- Move: `islamic-stories-research.md` to `docs/research/islamic-stories-research.md`
- Move: `islamic-stories-research-urdu.md` to `docs/research/islamic-stories-research-urdu.md`
- Move: `islamic-stories-image-links.md` to `docs/research/islamic-stories-image-links.md`
- Delete: root `qissacast-*.png`, duplicate root favicons, and empty server logs

**Interfaces:**
- Consumes: existing repository layout and `public/index.html` asset paths
- Produces: organized documentation paths and GitHub-safe ignore rules

- [ ] **Step 1: Add the missing ignore rule**

Add `demo-video/` while retaining the existing local/generated-file patterns.

- [ ] **Step 2: Move research documents and delete approved disposable files**

Use literal workspace paths; keep `public/favicon.png` and `public/favicon_32x32.png` untouched.

- [ ] **Step 3: Verify ignored and runtime files**

Run: `git check-ignore -v demo-video .env .audio-cache server.stdout.log`

Expected: each path is matched by `.gitignore`.

Run: `Test-Path public/favicon.png; Test-Path public/favicon_32x32.png`

Expected: both values are `True`.

### Task 2: Capture curated application screenshots

**Files:**
- Create: `docs/images/analytics-dashboard.png`
- Create: `docs/images/app-dashboard.png`
- Create: `docs/images/story-text.png`

**Interfaces:**
- Consumes: running app at `http://localhost:3000` and supplied analytics PNG
- Produces: stable README image assets

- [ ] **Step 1: Copy the supplied analytics image**

Copy it verbatim to `docs/images/analytics-dashboard.png`.

- [ ] **Step 2: Start the application and capture the dashboard**

Open the local app at a desktop viewport, wait for the UI, and save a full-page screenshot as `docs/images/app-dashboard.png`.

- [ ] **Step 3: Select a full story and capture its visible text**

Use the story selector and page controls to expose the full Urdu story text, then save the focused screenshot as `docs/images/story-text.png`.

- [ ] **Step 4: Inspect all three screenshots**

Expected: readable UI, no browser errors or secrets, and the story-text image clearly shows Urdu story content.

### Task 3: Rewrite README and verify repository

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: organized paths and curated screenshots from Tasks 1-2
- Produces: GitHub landing documentation

- [ ] **Step 1: Rewrite the README**

Include overview, screenshot gallery, features, requirements, setup, environment variables, commands, project structure, story sources, privacy/security notes, and testing.

- [ ] **Step 2: Check Markdown links and stale references**

Run: `rg -n "islamic-stories-(research|image-links)|docs/images|favicon" README.md public/index.html docs`

Expected: research links use `docs/research/`; screenshot links use `docs/images/`; favicon references remain under `public/` at runtime.

- [ ] **Step 3: Run automated tests**

Run: `npm test`

Expected: exit code `0` with all tests passing.

- [ ] **Step 4: Inspect Git state and repository file list**

Run: `git status --short; rg --files -g '!node_modules' -g '!.git'`

Expected: no disposable root screenshots, root favicon duplicates, logs, or visible `demo-video/` files; all intended app, docs, and screenshot files remain.
