# Urdu Story Narrator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local web app where users select an Urdu Islamic story from the markdown research pack and generate UpliftAI Orator MP3 playback.

**Architecture:** A minimal Node/Express server serves static frontend files and exposes `POST /api/narrate`. Story metadata and narrated Urdu scripts live in one data module, derived from `docs/research/islamic-stories-research-urdu.md`. Backend validation protects the UpliftAI key and enforces the 2,500-character Orator limit.

**Tech Stack:** Node.js, Express, built-in `node:test`, browser HTML/CSS/JavaScript, UpliftAI Orator REST API.

## Global Constraints

- Use `UPLIFTAI_API_KEY` on the server only.
- Call `POST https://api.upliftai.org/v1/synthesis/text-to-speech`.
- Use `outputFormat: "MP3_22050_128"`.
- Keep every bundled story below 2,500 characters.
- Default voice is `Dada Jee`, `v_yypgzenx`.
- Source story choices and guardrails from `docs/research/islamic-stories-research-urdu.md`.
- Do not add realtime voice chat, user-uploaded stories, accounts, saved history, or long-form chunking.

---

### Task 1: Project Skeleton and Validation

**Files:**
- Create: `package.json`
- Create: `src/stories.js`
- Create: `src/narration.js`
- Create: `test/narration.test.js`

**Interfaces:**
- Produces: `stories`, `voices`, `MAX_TTS_CHARACTERS`, `findStory(storyId)`, `findVoice(voiceId)`, `validateNarrationRequest(body)`

- [ ] Write tests for valid requests, unknown stories, unknown voices, and character limits.
- [ ] Run `npm test` and verify tests fail because modules do not exist.
- [ ] Implement the data module with Urdu stories derived from the markdown research pack.
- [ ] Implement validation helpers in `src/narration.js`.
- [ ] Run `npm test` and verify tests pass.

### Task 2: UpliftAI Narration Endpoint

**Files:**
- Create: `server.js`
- Modify: `package.json`
- Modify: `src/narration.js`
- Modify: `test/narration.test.js`

**Interfaces:**
- Produces: `createUpliftRequestBody(story, voice)` and `createApp({ fetchImpl })`

- [ ] Add tests that verify the UpliftAI request body and missing API key behavior.
- [ ] Run `npm test` and verify the new tests fail.
- [ ] Implement `POST /api/narrate` with local validation, server-side API key usage, and MP3 response forwarding.
- [ ] Run `npm test` and verify tests pass.

### Task 3: Static Urdu Narrator UI

**Files:**
- Create: `public/index.html`
- Create: `public/styles.css`
- Create: `public/app.js`
- Modify: `server.js`

**Interfaces:**
- Consumes: `GET /api/stories` and `POST /api/narrate`

- [ ] Add a small server test for `GET /api/stories`.
- [ ] Run `npm test` and verify the new test fails.
- [ ] Implement static serving, story list endpoint, RTL UI, voice picker, generate button, error display, and audio playback.
- [ ] Run `npm test` and verify tests pass.

### Task 4: Local Run Documentation and Verification

**Files:**
- Create: `README.md`
- Create: `.env.example`

- [ ] Document setup, `UPLIFTAI_API_KEY`, `npm install`, `npm start`, and local URL.
- [ ] Run `npm test`.
- [ ] Start the local server and verify it serves the app.
- [ ] If no API key is configured, verify the app shows the missing-key error from the backend.
