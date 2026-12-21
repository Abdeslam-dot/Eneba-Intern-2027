# AI usage log

The assignment requires the **full** AI conversation (prompts and responses).

- **Tool:** Claude (Claude app, agentic mode with access to the project folder).
- **How the full transcript is preserved:** the original conversation stays in the Claude app. Before submission it will be shared as a link to the chat (accepted by the assignment) and/or exported from the app's data export. The real export, not a rewritten version, will be added to this repository.
- **Summary vs transcript:** the milestone notes in DEVELOPMENT_LOG.md are summaries, **not** a substitute for the full transcript.

## How AI was used
- Phase 0: environment inspection, architecture, schema and API design. All decisions were reviewed and approved by me (see DECISIONS.md).
- Phase 1: AI wrote migrations, models, seeders and tests and ran them against MySQL in its own workspace. I re-ran them locally.
- Phase 2: AI wrote the catalog/search/homepage API and its tests, called every endpoint over HTTP, and ran a mutation check to confirm the tests catch real bugs. I reviewed the code and re-ran the tests locally.
- Phase 3: AI studied eneba.com's layout in a browser, built the React frontend and its tests, checked every page in headless Chrome (desktop + mobile), and fixed the issues found there. I reviewed the UI and re-ran it locally.
- Phase 4: AI built authentication and the cart (backend + frontend) with tests, ran the full sign-up → cart journey against the real API in headless Chrome, and found and fixed a 201-vs-200 status bug through a test. I reviewed the design decisions (D26–D30) and re-ran the tests locally.
- Phase 5: AI designed and built the transactional checkout with row locking, wrote a multi-process concurrency test and checked through a mutation run that it detects double sales, built the checkout and order pages, and ran the full customer journey in headless Chrome with database checks. I reviewed the locking design (D31–D35) and re-ran the tests locally.
- Phase 6: AI audited every page for accessibility (axe-core) and layout overflow, fixed what it found, hardened the API (security headers, rate limit, no leaked errors), added the slow-server notice and error pages, and wrote Playwright end-to-end tests with an isolated database, plus a mutation check showing they catch a real bug. I reviewed the findings and ran the tests locally.
- Phase 7a: AI inspected the backend and wrote the Render Docker setup (Dockerfile, .dockerignore, Apache/PHP config, entrypoint, pinned TiDB CA). It verified the build context, emulated the image runtime with Apache as www-data, proved verified TLS against a TLS-only MySQL user, and documented the Render variables. A real `docker build` couldn't run in the AI's workspace (Docker Hub blocked); I'll run the first real build.
- Phase 7a review: at my request, AI reviewed startup migrations and seeding for production safety. It reproduced the problems with experiments, reported them, and implemented the fixes I approved (manual migrations, guarded transactional `demo:install`, `APP_KEY` check, docs). I review and commit.
