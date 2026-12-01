# AGENTS.md

## Project

Minimal personal website - resume and highlights (projects, competitions and research). The blog code is kept but not published (see Blog). Deployed to Cloudflare Workers (static assets) via Workers Builds.

## Tech Stack

- **Astro 7** with `output: "static"` (fully static - no SSR adapter needed) and `@astrojs/sitemap`
- **Tailwind CSS v4** (`@tailwindcss/vite` Vite plugin - NOT `@astrojs/tailwind`, which is deprecated)
- **Cloudflare Workers (static assets)** - Workers Builds Git integration, serves the static `dist/` output, plus a small Worker script that runs only for `/api/*` (the chat, see Chat). No GitHub Actions needed. It replaced Cloudflare Pages in 2026-11 because Cloudflare builds new features on Workers only.
- **Node.js 22.23.4+** required (Astro 7)

## Commands

```bash
npm run dev      # Start the Astro dev server
npm run build    # Build to ./dist
npm run preview  # Preview production build locally
npm run build && npx wrangler dev   # Run the site and the chat Worker locally on :8787 (see Chat)
```

## Git

- Use **Conventional Commits** for every new commit (for example: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`).
- **Work longer, then commit once.** The history is public, so do not commit every small change. Make the edits for a feature or a batch of requests, then create a single commit for it. Only commit when asked, or when a piece of work is finished.
- Never push unless the user says so. A push to `master` deploys the site. Committing is not permission to push, and a go-ahead to push once does not carry over to later commits: ask again each time.
- When rewriting history, preserve commit contents and metadata unless the task explicitly requires changing them.

## Project Structure

```text
/
├── src/
│   ├── components/        # ChatHost (the chat's static shell), highlights, highlight cards, gallery, photo viewer, timelines
│   ├── content/
│   │   ├── highlights/    # Highlight entries (Projects / Competitions / Research), one Markdown file each
│   │   └── blog/        # Markdown blog posts (not published, see Blog)
│   ├── content.config.ts  # Content Layer API config (zod comes from astro/zod)
│   ├── layouts/
│   │   └── Layout.astro   # Shared page layout
│   ├── lib/
│   │   ├── highlights.ts  # Tracks (build / compete / research), their headings and URL sections, highlightUrl()
│   │   ├── experience.ts  # Experience data (the website's source of truth), rendered by ExperienceList.astro
│   │   ├── education.ts   # Education data, rendered by EducationList.astro
│   │   ├── timeline.ts    # TimelineItem, Bullet and TimelineLink types
│   │   ├── chat-context.ts # buildContext(): the whole site as plain text for the chat assistant, and sitePages(): the pages it may link to
│   │   ├── marketplace.ts # Live install counts with fallbacks (build time)
│   │   ├── count.ts       # Shared count formatting and rounding
│   │   └── image.ts       # imageSize(): pixel size of a /public image for width and height attributes
│   ├── worker/            # The chat Worker (index.ts, limiter.ts, prompt.ts, log.ts), see Chat
│   ├── integrations/
│   │   └── chat-context.ts # After the build, moves dist/chat-context.txt to src/worker/context.generated.txt
│   ├── scripts/
│   │   ├── chat.ts        # The chat (modes, wave, dock, saved conversation), loaded only when the pill is used or a minimised chat is restored
│   │   ├── dock.ts        # Moving and resizing the minimised chat, saved in localStorage (see Chat)
│   │   ├── thinking.ts    # The ten cat animations shown while Junior's answer has not started, one picked at random per message (styles: .think and .th-* in chat.css)
│   │   ├── chat.css       # The conversation's styles, imported as an inline string by chat.ts
│   │   ├── live-counts.ts # Refreshes install counts in the browser and adds the hover note
│   │   ├── drag.ts        # startDrag(): one pointer's drag, shared by the two 404 scripts
│   │   ├── fall-404.ts    # Falling, draggable "404" letters on the 404 page (skipped with reduced motion)
│   │   └── cat-stack.ts   # The cat photo pile on the 404 page: deal-in, flick, tilt, fan
│   ├── pages/
│   │   ├── index.astro    # Resume/home
│   │   ├── [section]/
│   │   │   ├── index.astro    # Section index: /projects/, /competitions/ or /research/
│   │   │   └── [id].astro     # Highlight detail page: /projects/<id>/, /competitions/<id>/ or /research/<id>/
│   │   ├── 404.astro          # The 404 page: falling letters and the cat photo pile (see 404 page)
│   │   └── _blog/             # Unpublished blog pages (the underscore keeps them out of the build)
│   │       ├── index.astro    # Blog listing
│   │       └── [id].astro     # Individual post
│   └── styles/
│       └── global.css     # @import "tailwindcss"
├── migrations/            # D1 schema for the saved chats (see Chat), applied with wrangler d1 migrations apply
├── public/
│   ├── _redirects         # Old site URLs (/portfolio, /home, /contact, /resumes/..., /achievements/...) redirected to current ones, plus the /go/ tracked links
│   ├── _headers           # Cache rules and the security headers
│   ├── og.png             # Social preview image
│   ├── media/cat/         # The 404 page's cat photos, one 540 x 720 WebP each
│   └── robots.txt         # Points to the sitemap generated by @astrojs/sitemap, disallows /go/ and /api/
├── resume/                # resume.tex (public one-page resume), resume-phone.tex (local copy with the phone number), secrets.tex (ignored)
├── astro.config.mjs
├── wrangler.jsonc
└── README.md              # GitHub Profile README (this repo is also the profile repo)
```

## Resume and website

- Source of truth: the website (the data in `src/lib/experience.ts` and `src/lib/education.ts`) holds all the information. LinkedIn is a bullet-for-bullet copy of it (see LinkedIn). The resume is a one-page selection of it: it may drop roles, bullets, courses and tech names, but whatever it says must agree with the website.
- Edit the website first, then bring LinkedIn in line, and update the resume if the changed text appears on it.
- `resume/resume.tex` is the curated one-page resume. `latexmk -pdf resume.tex` (run inside `resume/`) builds it and `.latexmkrc` copies the PDF to `public/Daan_Rosendal_Resume.pdf`. Keep it on one page and check the page count after every edit.
- The website (`src/components/ExperienceList.astro` and `EducationList.astro`) is the extensive version of the same history. Whenever a resume bullet, title, date or link changes, update the matching website entry in the same batch of work.
- The website keeps the longer content that the resume leaves out: course lists, second bullets, the "5 evaluations" CERN bullet and older roles such as Deltion College and GWBO. There is space for it, so never trim the website to match the resume.
- Roles that are left off the resume are flagged `earlier: true` in `src/lib/experience.ts`. They glow when the resume's "See all roles" link (`/#earlier-experience`) is opened. When a role is dropped from or restored to the resume, update its flag.
- The resume's last Experience row summarises those flagged roles: "Earlier experience, <first year>-<last year>: <names>", with the link "See all experience" to `/#earlier-experience`. List every `earlier: true` role as one name per employer (two projects at the same place count once), newest first, with the Oxford comma; the years span all of them. When another name would leave less than about 10 pt before the link, keep the newest names and end with "and N more". Update the row in the same batch whenever a role is flagged or unflagged, and re-check the page count. Never rename the `earlier-experience` anchor, because PDFs already in circulation link to it.
- Every `daanrosendal.com` link in `resume.tex` goes through `/go/resume` (for example `daanrosendal.com/go/resume/research/federated-learning-paper/`). The two rules at the end of `public/_redirects` send it on with a 302, and Cloudflare's edge analytics then count each click by path, which is the only way to see resume traffic because PDF clicks carry no referrer. Never delete those rules, or the resume links 404. When counting clicks in the edge data (`httpRequestsAdaptiveGroups`, `clientRequestPath_like: "/go/%"`), filter on `requestSource: "eyeball"`: Cloudflare's Early Hints cache adds a fake 504 row per hit that is not a visitor. Use another name for another source (`/go/<source>/...`), and keep it out of the sitemap (`robots.txt` disallows `/go/`).
- In `resume.tex`, comment out single bullets that might come back and delete everything else. Do not keep dead blocks.

## LinkedIn

- LinkedIn lists every bullet and mirrors the website (`src/lib/experience.ts`, `src/lib/education.ts`), not the one-page resume. The website is the source of truth: content that only exists on LinkedIn is added to the website first, then LinkedIn follows.
- After any change to a bullet, title, date, company or link in the website or the resume, check LinkedIn in the same batch of work. Read `https://www.linkedin.com/in/daanrosendal/details/experience/` and `/details/education/` with Claude in Chrome (the user is already signed in and the interface is Dutch), compare them with the website entries and report every mismatch.
- Never edit LinkedIn without asking. Show the exact new text for each change and wait for a yes before saving. Never sign in or enter credentials, and do not install LinkedIn automation tools or MCP servers (they cannot edit profiles anyway and put the account at risk).
- Never share or announce anything. Keep "Netwerk op de hoogte stellen" (notify network) off, and never click "Nu plaatsen" or any other post, share or "Connectie maken" button. After a save, the only screen to dismiss is "people you may know", with "Overslaan". If anything else appears (a post composer or a new prompt), stop and ask the user.
- When adding or editing a role, keep the profile headline unchanged ("Kopregel van profiel bijwerken": pick the current headline) and leave "Huidige functie beëindigen" unticked. Re-read the saved text afterwards, because typing into LinkedIn's rich-text boxes can drop characters.
- Expected differences, not drift: LinkedIn titles carry the type in brackets (for example "Cloud Solution Architect (Intern)"), the company is LinkedIn's entity ("Lakera, now part of Check Point"), and dates use Dutch month names. Projects synced from linked apps cannot be edited on LinkedIn. The plain "Via Rent Your Student Scrum Team (RYSST): <url>" line under the Print.one and Univé highlights on LinkedIn is the website's "Via Rent Your Student Scrum Team (RYSST)" link, not a bullet.

## 404 page

- `src/pages/404.astro` holds the markup and its CSS (`<style is:global>` is bundled into that page only). The behaviour lives in `src/scripts/fall-404.ts` (letter physics), `cat-stack.ts` (photo pile) and `drag.ts` (shared drag tracking). They are hand-written, with no animation or physics library.
- It must fit the window without scrolling, on laptops and phones. Sizes come from the window height (`--f` for the letters, `--sh` for the pile). The `6rem` is the body padding in `Layout.astro` and the `19rem` is the room for the text and button row: after changing either, or the copy, re-check the fit at a short laptop and a small phone size.
- Photos: one 540 x 720 (3:4) WebP per photo in `public/media/cat/`, cropped from the original with metadata stripped. There is no `-sm` or `full/` copy, because the pile is small and never opens the photo viewer. Cloudflare caches `/media/` for 30 days, so give a replacement photo a new file name instead of overwriting the old one. To add one, list it in the `cats` array in `404.astro` (with alt text and a tilt); the glow colors are sampled from the file at build time.
- It honors `prefers-reduced-motion` (static letters, no autoplay or springs) and works without JavaScript (a static row and a static pile).

## Chat

- **The chat UI is on** (`CHAT_UI_ENABLED` is `true` in `src/lib/chat-flag.ts`, since 2026-11-11). It was off from 2026-11-10 while the feature was unfinished. To switch it off on the website, set it to `false` and rebuild (the pill, the dock, and everything below go away). The Worker at `/api/chat` has its own kill switch (`CHAT_ENABLED` in `wrangler.jsonc`). Unfinished items: see the chat notes in the assistant memory (a movable dock, occasional database exports).
- When enabled, every page except the 404 has a typable "Chat with Daan's cat" pill (`src/components/ChatHost.astro`, included by `Layout.astro`; pass `chat={false}` to leave it out). It fades in after about 0.5 s, and the small chevron on its top-left corner (the side away from the send button, so the two never get mixed up on a phone) tucks it away: the pill slides out past the right edge and Junior's face stays as a tab on the right edge, which slides the pill back when used. The state is remembered without expiry (`localStorage` `chat:tucked`, set as `html[data-tucked]` by the head script before the first paint), and the tab is also what shows after an open chat is closed while tucked. **Phones (max-width 40rem) have no dock:** a phone has only two states once a conversation exists: full screen and collapsed into the edge tab. `setMode()` turns any `dock` into closed there, and the head script and the `pageshow` handler never set `data-chat="dock"` on a phone. The full-screen header on a phone has only the cross (the arrow-down-right minimise button is hidden below 40rem, where there is no dock to go to), and the cross collapses the chat exactly as minimise does on larger screens; Escape and a link in an answer do the same. Collapsing shrinks the water into the tab's own shape (the `to-tab` class, 0.6 s on an ease-in-out curve) (`moveSea()` with a `toSpot`, a clip-path to the tab's box) when `html[data-talk]` is set, and just sinks it to the pill when there is no conversation. The tab then opens the full screen out of its own box (`openFromTab()`). While a conversation exists, `html[data-talk]` (set by the head script from `sessionStorage` and kept in sync by `chat.ts`, any device) hides the pill and shows the tab with a chat bubble. A conversation is never ended from the UI (the tab session is its lifetime): on every screen size the cross only closes or collapses the window and the conversation stays. The chat is driven by `html[data-chat]`: absent (closed, only the pill), `open` (small window), `full` (water takeover: the first message on a phone, or the dock's expand button), `dock` (bottom right, never on a phone, see below). **On larger screens the first message opens the dock, not full screen (a phone floods the screen from the pill: `from-pill`, 0.7 s on an ease-in-out curve, with the text coming back as the water settles at 620 ms; a curve that rushes in and then creeps left a dead gap before the text):** `send()` in `chat.ts` calls `setMode('dock', pillRect())` and `growFromPill()` starts the window as the pill's own box (inline `--x/--y/--w/--h` and `border-radius`, one forced layout, then removed so the window's transitions run), with `html.chat-growing` holding the body back and fading it in at 330 ms and the dock's ground shadow and outer handles waiting, on a softer, slower curve (0.65 s) than the dock's other moves. Read computed style (the pill's corner radius) *before* `data-chat` is set: a read after it makes the browser compute the dock's final box first and use it as the transition's start, and the window then animates the wrong way. **The cross on the dock is the same animation in reverse** (`closeDock()` in `chat.ts`, the `chat-closing` and `chat-landing-*` rules in `chat.css`): the window shrinks into the tab or the pill (see below) while its content fades, the dock's bob and the pill's float stand still so the target stays put, at 340 ms the real tab or pill shows under the window and the window fades away over it, and at 520 ms `data-chat` goes. It is skipped (the window just closes) with reduced motion or when closing from full screen (the water sinks). **A closed conversation lives in the edge tab, not the pill (every screen size):** while `html[data-talk]` is set and there is no open chat, the pill is hidden and the tab is shown (CSS in `ChatHost.astro`, so it holds across pages), the cross on the desktop dock shrinks it into the tab (also when the pill was tucked, and with no conversation it goes back to the pill), and the tab then opens the chat out of its own box (`openFromTab()`: the dock, or the full screen on a phone) instead of unfolding the pill. `Spot` (`pillSpot()`, `tabSpot()`) holds the box and corner radius for both directions, read before any change for the reason above. The pill is therefore gone for as long as a conversation exists in the tab (the chat has its own field). When the pill is tucked it slides 1.6rem past the window's edge while the clip wipes it down to the tab's footprint, so its own rounded right end is outside the window and the remnant is flat on the right like the tab: no corners appear at the handover (keep `4.45rem` and `1.6rem` in step with the tab's size). An inline head script in `Layout.astro` sets `data-chat="dock"` from `sessionStorage` (`chat:v1`) before the first paint, so a minimised chat is already in place on the next page. Pages are full loads (no router); the conversation is restored from `sessionStorage` (turns, draft, id, and how far the log is scrolled up from its end, so a link click or a refresh keeps the reading position), `pageshow` handles the back-forward cache, and `@view-transition` keeps the dock steady. `src/scripts/chat.ts` is fetched only when the pill is used (hover, focus, click) or when a minimised chat has to be restored, so Lighthouse stays at 100. Links in answers to real site pages (checked against `/chat-pages.json`, built from `sitePages()`) minimise the chat to the dock and then navigate. The chat is Junior, Daan's cat: its avatar is `public/media/cat/junior-clean.webp` (a 96 px crop of `tower.webp`, face and ears centered, the holly leaf in the background retouched out (new file name per change: /media/ is cached for 30 days)) and the system prompt makes the bot Junior. The minimised dock can be moved (by its header) and resized (any of its four edges and four corners, up to the whole window minus a 0.5rem margin; the handles also reach 0.75rem outside the window through a frame layer above it, `.chat-grab`, which covers only that frame and the 1px border, because the window clips its own children and its border is not content; the ground shadow is in `.chat-floor` below it; inner corner handles are 1.1rem so they never overlap the buttons) on screens wider than 40rem and taller than 34rem (`src/scripts/dock.ts`, lazy with `chat.ts`). The layout is `{r or l, b or t, w, h}` in px (distance from the nearest side and the nearest of top and bottom, then the size; a dock dropped in the left or top half is saved from that edge, so it stays there when the window is resized, and the default gap from the right or bottom is left out) in `localStorage` `chat:dock`, per device, never sent anywhere. The head script in `Layout.astro` sets it as `--s-r/-l/-b/-t/-w/-h` on `<html>` (plus `data-dock-side="left"`) before the first paint, and `ChatHost.astro` derives `--dock-w/h/r/b` from it with CSS clamps (min 21 x 20rem, never off screen, never rewritten by a window resize; without a saved size the width is 23rem (21rem on windows narrower than about 1120px, `clamp(21rem, 30vw, 23rem)`) and the height is the window's minus 2rem and at most 64rem from 72rem of width up (where the page slides aside), and 86dvh between 26rem and 60rem below that (`--dock-h-auto`)): the dock and the water's clip (`.chat-sea.docking`) both read those, so change the dock's box only there. While the dock is open the page column keeps to the space left of it (CSS on `html[data-chat='dock'] .chat-page` in `ChatHost.astro`, from the same `--dock-*` variables): it slides left by the overlap, and once its side margin is used up it gets narrower, down to 42.5rem (the site's own 3-column layout starts at 680px of window plus the padding), so the dock is cleared from about a 1030px window up (below that some overlap remains). A dock saved from the left edge gets the same room on the left (the page column moves right). While the dock is dragged or resized the column holds still (`freezePage()` in `dock.ts`) and eases to its new room on drop. `Layout.astro` gives the body `.chat-page` instead of `max-w-3xl mx-auto` when the chat is on (a page without the chat keeps the Tailwind classes), because margin-left must be a length to ease. The squeeze stops at 42.5rem on purpose: much of the site (the timeline's short and long labels, the photo grids) switches on window-width breakpoints, so a narrower column would show the wide layouts in a narrow box (going lower needs those turned into container queries). A reset button in the header (only when a layout is saved) or a double click on a handle restores the default. While an answer has not started, the reply bubble shows one of ten cat animations (`thinking.ts`, picked at random, never the same twice in a row; with reduced motion they are still pictures with their words). limmat empties its container when a renderer is created, so the renderer is made with the first words of the answer, not before (making it earlier wipes the animation). Answers are markdown, rendered by limmat (our own streaming renderer, from npm; it builds DOM nodes only, never HTML) with `@speed-highlight/core` (through `limmat/highlight`, colors in `chat.css`) loaded lazily per language for code blocks, and KaTeX (`limmat/katex`, `renderMath` in `chat.ts`) for math like `$x^2$` and `$$...$$`. KaTeX and its stylesheet load only when an answer has a formula, and the stylesheet is imported as `?inline` and injected by hand, because a plain CSS import would be inlined into every page by `inlineStylesheets: 'always'`.
- The Worker answers with Workers AI (`MODELS` in `src/worker/index.ts`: Gemma 4 first, GLM 4.7 flash next; both run with `enable_thinking: false`, because their thinking would use up the answer's token limit and leave `content` empty (verified through the REST API 2026-11-30, GLM 4.7 flash with a 16 token limit returned null content without it); any error from a model, except the day's allowance being used up (3036, shared by all models), moves on to the next one). It is on the Free plan on purpose: the allowance is 10,000 neurons a day, shared by the whole account, and nothing bills past it. Check the model catalog and changelog when changing the model, because free access to models keeps shrinking.
- The system prompt (`src/worker/prompt.ts`) is deliberately short and loose: Daan wants the bot as free as possible (text only, sandboxed, configured on purpose so visitors can have fun), with the whole site text injected as context. Do not add topic restrictions or refusal rules without asking. The site text comes from `src/lib/chat-context.ts` (the same experience, education, and highlight data the pages use), is written to `dist/chat-context.txt` during the build and moved to the gitignored `src/worker/context.generated.txt` by `src/integrations/chat-context.ts`, and is bundled into the Worker. So the website stays the single source of truth: never hand-write facts into the prompt, and run `npm run build` before `wrangler dev`. The prompt just tells the model that Daan is a man.
- Layers, in order: `Origin` and method checks, Turnstile (Managed, `daanrosendal.com` only, secret in the Worker secret `TURNSTILE_SECRET`), then the Durable Object `Limiter` (`src/worker/limiter.ts`, one instance per UTC day): 50 messages a day and 20 a minute per visitor (salted hash of the IP), 4,000 neurons per visitor (half of the gate), and 8,000 neurons a day overall (80% of the allowance, the margin covers wrong estimates). It holds back an estimate before the AI call and swaps in the real usage afterwards. A 3036 error from Workers AI closes the chat for the rest of the UTC day.
- `wrangler.jsonc` sends only `/api/*` to the Worker (`assets.run_worker_first`). Never widen it: every request that runs the Worker counts against the 100,000 a day Free limit, and static pages are free and unlimited. `_headers` and `_redirects` do not apply to Worker responses, so the Worker sets its own headers.
- Saved chats: every question and answer is written to D1 (`DB`, database `daanrosendal-chats`, created in the EU jurisdiction, which cannot be changed later) by `src/worker/log.ts`, after the response has gone out (`waitUntil`, so a failing database never touches the chat). Schema: `migrations/0001_create_chat_log.sql`, two tables, `conversations` (one per chat: random browser id, country, device, browser and OS family, language, window size bucket, color scheme, entry page, referrer host, plus `visitor`, `city`, `region`, `timezone`) and `turns` (one per question: `turn_number`, page, `source` pill, full, or dock, question, answer, `outcome` including the blocked ones, finish reason, model, `prompt_version`, tokens, neurons, `ttft_ms`, `ms`). Kept indefinitely, except that the daily cron (03:17 UTC, `scheduled()` in `index.ts`, `clearOld()` in `log.ts`) sets `visitor`, `city`, `region`, and `timezone` to NULL on chats older than 90 days (in chunks of 1,000). `visitor` is the same salted IP hash the limiter uses (stable, so the salt `TURNSTILE_SECRET` must not be rotated). Never stored: the IP address, the user-agent string, coordinates, the postal code, the network name (ASN), and cookies or tracking ids. The stored answer is the model's raw text (dashes included, so `SELECT` shows whether the prompt rules work; the browser replaces them on display). **Migrations are applied by hand, never by the deploy:** `wrangler deploy` does not run them, so after adding a file to `migrations/` run `npx wrangler d1 migrations apply daanrosendal-chats --remote` before (or right after) pushing, and keep the Workers Builds deploy command as `npx wrangler deploy`. Read it with `npx wrangler d1 execute daanrosendal-chats --remote --command "select ..."`. There is a short privacy page at `/privacy/` (`src/pages/privacy.astro`), deliberately not linked from anywhere on the site (the owner's choice, 2026-11-11): only Junior's page list and the sitemap know it. It states what is saved, so update it whenever `migrations/` or `log.ts` change what is stored, and never write anywhere that chats are not stored. Time Travel keeps only 7 days of backups on the Free plan, so export the database now and then (`wrangler d1 export`).
- Telegram ping: every question and its answer (not for `ip_*` limit hits, which could be a flood) sends Daan a Telegram message from `src/worker/notify.ts`: both texts in quotes (cut to 1,000 and 2,000 characters, and further until the whole message fits Telegram's 4,096), then place, timezone, device, browser, OS, language, window size, color scheme, page, source, referrer, model, outcome, tokens, neurons, timings, and short conversation and visitor ids. It is Telegram HTML, so everything goes through `esc()`. It runs inside the `save()` closure after the response (`waitUntil`, no added latency), never throws, and logs only `telegram_error` with a status or error name (the request URL holds the token). Secrets `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` (`wrangler secret put`; never enter, print, or log them); with either missing nothing is sent. `/privacy/` states it, so keep it in sync.
- Daily probe and alerts: the 03:17 UTC cron also runs `runProbe()` (`src/worker/probe.ts`): it asks every model in `MODELS` for one word through the same AI binding and streaming path as the chat (about 10 neurons a day, 30 s timeout each, a model that fails is tried once more after 10 s), says nothing when all answer, and sends a Telegram alert when one fails ("degraded", the chat still works on another model) or all fail ("down"), with the error code, or when the probe itself crashes. It is skipped with `DRY_RUN`. Trial since 2026-12-01, to be removed: a second cron (`17 0-2,4-23 * * *`) runs the probe every other hour with `alert: false` (only the `probe` log line, no Telegram, no `clearOld()`), because Gemma timed out in the 03:17 run on two nights while answering in under a second by day; the Workers logs and the `aiInferenceAdaptive` GraphQL dataset (its `inferenceTimeMs` shows the real time when the probe gave up) show whether it is slow only at night or in every scheduled run. Failures are logged with `console.error` (`logError()` in `index.ts`, `notify.ts`, `probe.ts`) because Workers Issues (`observability.issues.enabled` in `wrangler.jsonc`, a free beta) records those. Never send the token or a request URL in an alert or a log line. Browser timeouts in `chat.ts`: 15 s for the human check's script, 45 s for the first words, 30 s of silence in the stream, and no limit on the answer itself. Tests and type checks do not exist yet; when added, they belong in the Workers Builds build command (`npm test && npm run build`, set in the dashboard).
- Kill switch: set `CHAT_ENABLED` to `"0"` in `wrangler.jsonc` and deploy. Console logs are one JSON line per request with no message text (the text goes only to D1).
- Local testing: `.dev.vars` (gitignored) holds Cloudflare's public Turnstile test secret and `DRY_RUN=1`, which streams a canned answer and spends no neurons. Remove `DRY_RUN` to call the real model, which spends real neurons from the account's daily allowance even locally. Locally the dialog uses Turnstile's test sitekey. The `AI` binding is always remote, so `wrangler dev` needs a Cloudflare login (in a non-interactive shell it fails to start). To test the saving without one, use a throwaway config that leaves out `ai` (with `DRY_RUN=1`), apply the migration with `wrangler d1 migrations apply DB --local`, and trigger the cron with `curl localhost:<port>/cdn-cgi/local/scheduled`.
- Do not add the Astro Cloudflare adapter for this: the site stays fully static.

## Blog

- The blog is deliberately not published: `src/pages/_blog/` is ignored by the router, so there is no `/blog/` page, no sitemap entry and nothing to index. The collection in `src/content/blog/` and its schema stay in place.
- `src/content/blog/first-post.md` is a placeholder. Replace it with a real post before publishing.
- To publish: move `src/pages/_blog` back to `src/pages/blog`, link to it from the home page, and add an RSS feed (`@astrojs/rss`) if wanted. The sitemap then picks the pages up on its own.

## Styling Conventions

- **Dark mode** is system-preference only (`prefers-color-scheme`) - no toggle, no JS. Tailwind v4 handles this automatically via `dark:` utilities.
- **Use `neutral-*` for all dark mode color variants** - Tailwind v4's `gray-*` and `zinc-*` both have a blue/cool tint in oklch color space. `neutral-*` is truly colorless. Light mode can use `gray-*` as normal.
- **Icons**: `@lucide/astro` for UI icons. Brand icons (GitHub, LinkedIn) must be inline SVGs with `fill="currentColor"` - Lucide removed brand logos due to trademark concerns.

## Images and performance

- The site is tuned for a Lighthouse score of 100 on every page (mobile and desktop, light and dark). Re-check with `npx lighthouse <url>` after changes to layout, images or colors.
- Photos live in `public/media/` as **WebP**. Per photo keep three sizes: `name.webp` (about 420 px wide, or 600-800 px for a lead photo), `name-sm.webp` (200 px, or 360 px for a lead photo, used by `srcset` on phones) and `full/name.webp` (up to 2400 px, opened in the photo viewer). Strip metadata (EXIF, location) before adding a photo.
- A YouTube demo video (`galleryVideo`) shows a local copy of its thumbnail from `public/media/youtube/<video id>.webp` (about 420 px wide), so the page makes no request to YouTube before the visitor plays it. Add that file together with the video id.
- The 404 page's cat photos are 540 x 720 (3:4) WebP files in `public/media/cat/`, cropped from the originals with metadata stripped, and listed in `src/pages/404.astro`.
- Cards on the home page use a baked 16:9 crop of 560 x 315 set with `cardImage` in the entry's frontmatter.
- Give every `<img>` a `width` and `height` (see `src/lib/image.ts`) and load the first image on a page eagerly with `fetchpriority="high"`.
- Muted text uses `text-gray-500 dark:text-neutral-400` or darker, so contrast stays at 4.5:1 or better. Do not use `gray-400` or `neutral-500` for text.
- Use a hyphen, not an en or em dash, in copy, titles and dates.
- Use the Oxford comma in lists of three or more ("A, B, and C"), on the site, the resume and LinkedIn.

## Live install counts

- `{installs}`, `{downloads}`, `{total}` and `{asOf}` in a highlight entry are filled at build time by `src/lib/marketplace.ts` (with fallbacks from the frontmatter) and wrapped in `<span data-live>`. `src/scripts/live-counts.ts` refreshes them in the visitor's browser from the Marketplace and Open VSX, and only then shows " as of today". Both APIs allow cross-origin requests. If a request fails the numbers from the build stay. Numbers that were refreshed live get a dotted underline and a small hover and focus note ("Fetched live from ...").

## Hard Constraints

- **`README.md` is the GitHub profile README** and controls the public profile page. Only edit it when asked, never delete it, and keep it minimal: one sentence and a row of text links to the site, resume, LinkedIn and email. No badges, stats cards, skill icons or hotlinked third-party images, and no `daanrosendal.com` paths other than the home page and the resume PDF.
- Do not add GitHub Actions YAML - Workers Builds handles deploys.
- Keep the chat on the Cloudflare Free plan: no Workers Paid features, no paid-only models, and no widening of `run_worker_first` (see Chat).
- **Anything that costs money is avoided by default**, on Cloudflare or anywhere else: paid plans, paid features, overage, per-use billing, paid third-party services, and domains or subscriptions. Pick a free option, or leave the feature out, and say what the free limit is. Only if a paid item is truly needed, explain why, what it costs (per month or per use), and the free alternatives, then wait for the owner's explicit yes in chat before adding it. A yes covers that one item, not later ones. Never add a card, a billing upgrade, or a paid-tier-only API call on your own.
- Content collections must use the **Content Layer API** (`src/content.config.ts` with `loader`). The legacy v2 API was removed in Astro 6.
- Use `entry.id` not `entry.slug` - slug was removed in Astro 6.

## Deployment

Push to `master` → Workers Builds auto-builds and deploys the `daanrosendal` Worker.

Workers Builds settings (Worker `daanrosendal` > Settings > Builds):

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Static assets: `assets.directory` in `wrangler.jsonc` is `./dist`. `not_found_handling` is `404-page`, which serves `dist/404.html` (the cat page) with a 404 status. Without it unknown URLs get a bare 404.
- `public/_redirects` and `public/_headers` work the same as on Pages. `public/.assetsignore` keeps `.DS_Store` out of the upload.
- Node.js: the Workers Builds default is fine (Astro 7 needs 22.23.4 or newer). Set a `NODE_VERSION` build variable only to pin a different one.
- `workers_dev` is `false`, so the site is served only on `daanrosendal.com` (and `www`, which redirects to it) and no second host gets indexed. Set it `true` only while testing a change on `daanrosendal.<account>.workers.dev`, and back to `false` afterwards.
- The domains `daanrosendal.com` and `www.daanrosendal.com` are Worker custom domains. The old Pages project was deleted on 2026-11-08, and Pages can be set up again from this repo if ever needed.
- Rollback: `npx wrangler rollback` or Deployments > Rollback in the dashboard.
