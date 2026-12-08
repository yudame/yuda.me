# Plan: security catch-up, December 2026

## Goal

Close this repo's open critical and high Dependabot alerts where a fix exists, without breaking the build. Mediums and lows ride along where the same lockfile bump covers them.

## Findings (2026-12-08)

21 open alerts, all in **development** dependencies (the build toolchain: tailwindcss, postcss, autoprefixer, concurrently). Nothing ships to the browser from `node_modules`; the site is static HTML plus one built CSS file. One critical (shell-quote, via concurrently), eleven high, eight medium, one low.

| Package | Alerts | Now | Fixed in | Path |
|---|---|---|---|---|
| shell-quote | #14 critical, #16 high | 1.8.3 | 1.9.0 | concurrently |
| lodash | #13 high, #3 medium | 4.17.21 | 4.18.0 | concurrently |
| postcss | #18, #19 high; #15, #23 medium | 8.5.6 | 8.5.23 | direct |
| nanoid | #28 high | 3.3.11 | 3.3.12 | postcss |
| source-map-js | #36 high | 1.2.x | 1.2.2 | postcss |
| browserslist | #30 high | 4.x | 4.28.7 | autoprefixer, tailwind |
| cross-spawn | #41 high | 7.0.6 | 7.1.0 | tailwind > sucrase > glob |
| glob | #2 high | 10.4.5 | 10.5.0 | tailwind > sucrase |
| minimatch | #6 high | 9.0.5 | 9.0.7 | glob |
| brace-expansion | #25 high, #32 medium | 2.0.x | 2.1.7 | minimatch |
| picomatch | #11 medium | 2.3.1 | 2.3.2 | chokidar (tailwind) |
| postcss-selector-parser | #27 low, #37 medium | 6.1.x | 6.1.5 | tailwind |
| minimatch | #39, #40 medium | 9.0.x | 11.0.8 | glob 10 (major) |

A trial `npm audit fix` in a scratch copy moved every package above except the last row to a fixed version within its current major, with **no change to `package.json`**: shell-quote 1.12.0, lodash 4.18.1, postcss 8.5.34, nanoid 3.3.20, source-map-js 1.3.0, browserslist 4.29.6, cross-spawn 7.1.2, glob 10.5.0, minimatch 9.0.9, brace-expansion 2.1.8, picomatch 2.3.2, postcss-selector-parser 6.1.6.

## What will be built

1. `npm audit fix` (no `--force`) in the workspace: `package-lock.json` changes only. No package.json range change, no override, no major bump.
2. Confirm with `npm ls` that every package in the table except the last row resolves at or above its fixed version.
3. One commit: lockfile only, message naming the alerts it closes.

## Out of scope

- minimatch #39/#40 (medium): fixed only in minimatch 11, which glob 10 (inside sucrase, inside tailwindcss 3) does not accept. Closing them needs a glob/sucrase major or a tailwind 4 move. Quiet repo, medium severity: left open and listed for the weekly review (P-058). Also left: npm-audit-only glob mediums (not Dependabot alerts here), same cause.
- No Dependabot config, no CI checks, no rulesets, no tailwind 4 migration, no lockfile format change.

## How it lands

This repo's past changes land as commits from Valor task branches onto `main`, merged by the kernel; push to `main` deploys to GitHub Pages. The change is dev-only, so the deployed site's only exposure is the built CSS, which the verification below compares.

## Verification

- `npm ci` from the new lockfile succeeds (clean install, as CI does).
- `npm test`: builds the site into a temp dir and runs the existing node:test checks on the output.
- Built CSS unchanged in substance: `npm run build` before and after, diff `dist/styles.css` (expect identical, or a difference only from autoprefixer/browserslist data, which is inspected and named).
- Start smoke: `npm run dev` starts tailwind watch and the server; `curl localhost:8080/` returns 200; then stop it.
- `npm ls` confirms the versions in step 2; `npm audit` shows only the out-of-scope minimatch/glob mediums.

A failure in any of these that is caused by a bump means that package is reverted from the commit and becomes its own task, named in the delivery.

## Delivery

Alerts expected to close: 19 of 21 (#2, #3, #6, #11, #13, #14, #15, #16, #18, #19, #23, #25, #27, #28, #30, #32, #36, #37, #41). Dependabot closes them after the merge to `main` is scanned; the delivery says which were seen closed and which await the rescan. Left open: #39, #40 (medium, need a major), for the weekly review. No critical left open.
