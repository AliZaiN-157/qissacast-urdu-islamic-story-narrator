# GitHub Repository Cleanup Design

## Goal

Prepare the Urdu Islamic Story Narrator repository for GitHub by removing disposable local artifacts, organizing supporting documents, preserving runtime assets, and making the README a complete project entry point.

## Repository Structure

- Keep application entry points and package metadata at the repository root.
- Keep browser-served assets, including both referenced favicon files, in `public/`.
- Keep application data and narration modules in `src/` and tests in `test/`.
- Move research notes and image-source notes into `docs/research/`.
- Keep implementation specifications and plans under `docs/superpowers/`.
- Exclude the self-contained `demo-video/` project from Git with `.gitignore`.

## Cleanup

- Remove the five `qissacast-*.png` development screenshots from the root.
- Remove duplicate root favicon files after confirming the application only references the copies in `public/`.
- Remove empty server log files; all `*.log` files remain ignored.
- Preserve local-only `.env`, `.audio-cache/`, `.playwright-mcp/`, and `node_modules/` through existing ignore rules.

## README

The README will explain the product, its major features, prerequisites, installation, environment setup, start and test commands, project structure, story-source notes, and GitHub-safe handling of secrets and generated files. Links to research documents will use their new paths.

## Verification

- Search for stale references to moved documents and deleted assets.
- Confirm every favicon path referenced by `public/index.html` exists.
- Run the automated test suite.
- Inspect Git status and ignored-file behavior, especially for `demo-video/`, `.env`, caches, logs, and screenshots.
