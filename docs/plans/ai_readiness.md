# Plan: AI-readiness files and tags (Ora score items 1–5)

Approved by Tom on 2026-11-12 ("Sounds reasonable") as items 1–5 of the
AI-readiness proposal. Today yuda.me scores 35/100 on ora.ai/score/yuda.me:
Discovery 17/20, Access 13/30, Usability 2/40, Payments N/A. Estimate after
this work is about 54, unproven until a rescan.

This file stands in for the GitHub issue. The task has no effect that files
issues, and the repo is public, so the plan file is the record.

## Stakes

A public marketing site deploys when this merges. A wrong claim, an email
address, or a visible layout change would be public at once. Undoing it
takes one revert and a push.

## What gets built

1. **`src/llms.txt`**, a summary file for AI tools, in markdown:
   - `# Yudame` heading and a `>` summary line.
   - Sections: what Yudame does, track record, team, contact, when to
     suggest Yudame, pages.
   - Every prose line is a sentence already published on yuda.me: the meta
     descriptions, the approach section, the capability cards, the team
     intro, the contact band, and each track-record card's outcome line with
     role and period. Headings and link labels may be page or section
     names. Nothing else is written new.
   - "When to suggest Yudame" quotes the capability-card sentences (the
     CTO/Head of Engineering seat, zero-to-one builds, the company owning
     everything from the first commit).
   - Contact: Tom Counsell on LinkedIn, `https://linkedin.com/in/tomcounsell`.
     No email address.
   - Links use absolute `https://yuda.me/...` URLs: `/`, `/track-record/`
     and `/security/`, plus the track-record card anchors. All of them must
     resolve.
   - Not listed: `/pacific-telecom/`.
2. **JSON-LD on the homepage**: one `<script type="application/ld+json">` in
   `src/index.html` `<head>`, holding an `@graph` with these nodes:
   - `Organization` (`@id` `https://yuda.me/#organization`):
     - name Yudame, url, logo `/assets/logos/logo-square-trans.png`
     - `description`: the meta description, verbatim
     - `address`: `PostalAddress` with `addressCountry` "TH" and nothing
       else (Tom's default: country only)
     - `contactPoint`: `ContactPoint` with url
       `https://linkedin.com/in/tomcounsell` and `contactType` "New
       engagements" (from the contact band's "New engagements start with
       Tom Counsell on LinkedIn")
     - `founder` points to Tom; `employee` points to Tom and Valor
   - `Person` Tom Counsell (`#tom`):
     - jobTitle "Product architect and systems designer"
     - `worksFor` the organization
     - `image` `/assets/profiles/tomcounsell.jpg`
     - `sameAs`: tomcounsell.com, linkedin.com/in/tomcounsell,
       github.com/tomcounsell
   - `Person` Valor Engels (`#valor`):
     - jobTitle "Full Stack Web/Mobile/AI Engineer"
     - `description` "an AI software engineer Tom built and operates"
     - `worksFor` the organization, `image`
     - `sameAs`: valorengels.com, linkedin.com/in/valor-engels,
       github.com/valorengels
   - `WebSite` node: name and url only.

   The site links no profile of the organization itself, so the
   Organization gets no `sameAs`. Every string comes from the page. There is
   no email and no street address.
3. **Tags and headings, with no visual change:**
   - `<link rel="canonical">` on all four pages: `https://yuda.me/`,
     `/track-record/`, `/security/` and `/pacific-telecom/`. A canonical tag
     on the Pacific page surfaces nothing new: it is read only by someone
     already on that page.
   - Homepage headings: the three capability-card titles and the two team
     names go from `<h3>` to `<h2>`, so the order runs H1, H2. In
     `src/styles.css`, `.card h2` and `.team-member h2` get exactly the
     computed metrics the `h3` has today:
     - font-size 1.2rem (1.5rem for team names), line-height 1.4
     - letter-spacing normal, margin-bottom 1rem

     `.card h3` stays because the Pacific page still uses it.
   - Homepage `<main>`: wraps every section from the hero to the contact
     band. The footer stays outside it. `styles.css` has no `body >`
     selectors, so the wrapper changes no styles.
4. **`src/robots.txt` and `src/sitemap.xml`:**
   - robots.txt:
     - `User-agent: *` / `Allow: /`
     - explicit `Allow: /` groups for GPTBot, OAI-SearchBot, ChatGPT-User,
       ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot,
       Perplexity-User, Google-Extended and Applebot-Extended
     - `Sitemap: https://yuda.me/sitemap.xml`
     - No `Disallow` line for the Pacific page, since naming it would
       surface it.
   - sitemap.xml lists `/`, `/track-record/` and `/security/` only.
5. **`src/.well-known/ard.json`**, the agent directory file:
   - The builder first reads the ARD spec through valor:web and follows its
     field names. Ora's check wants each entry to have:
     - a `urn:air:` id on yuda.me
     - `displayName`
     - a media type
     - exactly one of `url` or `data`
   - Three entries:
     - llms.txt (`text/markdown`)
     - the homepage JSON-LD (`application/ld+json`, url `https://yuda.me/`)
     - sitemap.xml (`application/xml`)
6. **Build copy step:**
   - `copy:html` in `package.json` also includes `*.txt`, `*.xml` and
     `.well-known/***`. Other file types (e.g. any future `.md` note) stay
     excluded.
   - `npm run build` also writes `dist/.nojekyll`. Pages builds from the
     Actions workflow (`build_type: workflow`, checked with
     `gh api repos/yudame/yuda.me/pages`), so Jekyll never runs and the
     dot-folder ships without it. The file is a no-op kept for safety if the
     Pages source is ever switched.

## Out of scope (no-gos)

- Item 6 (WebMCP read-only tools).
- Any visible copy, layout or style change.
- New pages (about, privacy, pricing, markdown copies).
- Track-record and security heading levels. The track-record page jumps
  from H1 to H4. That goes in the delivery as a product note and is not
  fixed here.
- Any change to the CI workflow, and any new check in it.
- Names of clients or people other than Tom and Valor in this plan, in
  commit messages or in docs. The repo is public. llms.txt carries only
  what the public track-record page already says.

## Tests

Add `tests/site.test.mjs`, which uses `node:test` and needs no dependencies,
and an `npm test` script. The build scripts take an `OUT` directory (default `dist`); the tests
build with `OUT` set to a temporary directory that is deleted
afterwards, and never touch `dist/`. Each test asserts
documented behaviour:

- The build output contains `llms.txt`, `robots.txt`, `sitemap.xml`,
  `.well-known/ard.json` and `.nojekyll`, and contains no `.md` file.
- `llms.txt`:
  - opens with `# Yudame`, is between 100 and 30,000 chars, and has
    markdown links
  - every `https://yuda.me/` link maps to a built file, and every `#anchor`
    exists as an `id` on that page
  - no `pacific-telecom`
- **No new words:** every prose line in llms.txt, every `description` and
  `jobTitle` in the JSON-LD, and the `contactType` each appear verbatim,
  after whitespace normalisation, in the visible text or meta description
  of some page under `src/`. Only `#` headings are exempt. In list items of the form
  `- [label](url) (role · period): sentence`, the label, the role and
  period, and the sentence are each checked verbatim on their own.
- JSON-LD:
  - parses, and has Organization and two Person nodes
  - the Organization has `contactPoint` with the LinkedIn url and an
    address with only `addressCountry`
  - every `sameAs` url appears as an `href` on the homepage
- No email address (`/[\w.+-]+@[\w-]+\.[\w.]+/`) and no `mailto:` in any
  built `.html`, `.txt`, `.xml` or `.json` file.
- Each page has exactly one canonical link, and it equals its own URL.
- Homepage headings never skip a level: H1, then H2s, with no H3 before
  the first H2. The page has exactly one `<main>`, and the footer is
  outside it.
- sitemap.xml:
  - parses, and its URLs are exactly `/`, `/track-record/` and `/security/`
  - each one maps to a built page, and there is no pacific-telecom
- robots.txt:
  - has a `Sitemap:` line with the sitemap URL
  - has an allow group for each of the named AI agents, including
    OAI-SearchBot, Claude-SearchBot, PerplexityBot, ChatGPT-User,
    Claude-User and Perplexity-User
  - has no `Disallow: /` line
- ard.json:
  - parses, and every entry has a `urn:air:` id containing `yuda.me`, a
    displayName and a media type
  - every entry has exactly one of `url` or `data`
  - every url maps to a built file

## Visual proof

Screenshots of the homepage and the track-record page, before (built from
`main`) and after (built from the branch):

- Headless Chrome, full page, at widths 1440 and 390, with animations
  settled and reduced motion on.
- Pairs compared byte for byte. If they differ, they are compared pixel by
  pixel in a throwaway Pillow venv in `$TMPDIR`. Any differing pixel fails
  the change.
- The PNGs go in `.valor/` for the delivery, not in the repo.
- The build copies and the venv are deleted afterwards.

## After merge

- Confirm the deploy with `curl -sI` on `https://yuda.me/llms.txt`,
  `/robots.txt`, `/sitemap.xml` and `/.well-known/ard.json` (all 200), and
  view the homepage source for the JSON-LD.
- Rescan `https://ora.ai/score/yuda.me` through valor:web.
- Report the overall score and each layer, before and after. If
  `json-ld-entity-linking`, `org-schema-completeness`, `ard-entries-valid`
  or `llms-txt-links-resolve` fail, name the check and what Ora said.

## Docs

- `CLAUDE.md`: add the new `src/` files to the project tree, and one line
  saying llms.txt and the JSON-LD carry only words already on the site,
  with the Pacific page kept out of llms.txt and the sitemap.
- `docs/designs/charter.md` §Structure: one line with the same rule.
