// Tests for the built site: the files for AI tools, the homepage
// structured data, canonical links and heading order. Builds into a
// temporary directory (never ./dist) and deletes it afterwards.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
let out;

before(() => {
    out = fs.mkdtempSync(path.join(os.tmpdir(), 'yudame-build-'));
    execSync('npm run build', { cwd: root, env: { ...process.env, OUT: out }, stdio: 'pipe' });
});
after(() => fs.rmSync(out, { recursive: true, force: true }));

const read = (rel) => fs.readFileSync(path.join(out, rel), 'utf8');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) =>
    s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&copy;/g, '©').replace(/&#39;/g, "'").replace(/&quot;/g, '"');

const pages = { '/': 'index.html', '/track-record/': 'track-record/index.html', '/security/': 'security/index.html', '/pacific-telecom/': 'pacific-telecom/index.html' };

// Visible text plus meta descriptions of every page in src/: the corpus that
// new machine-readable prose must be quoted from.
function siteCorpus() {
    const files = [];
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p);
    });
    walk(path.join(root, 'src'));
    return files.map((f) => {
        const html = fs.readFileSync(f, 'utf8');
        const metas = [...html.matchAll(/<meta\s+name="description"\s+content="([^"]*)"/g)].map((m) => m[1]);
        const body = html.split(/<body[^>]*>/)[1]
            .replace(/<script[\s\S]*?<\/script>/g, ' ')
            .replace(/<svg[\s\S]*?<\/svg>/g, '')
            .replace(/<[^>]+>/g, ' ');
        return norm(decode(metas.join(' ') + ' ' + body));
    }).join(' \u0000 ');
}
// Tags are replaced by spaces, so "a<span>b</span>." reads "a b ." — compare
// with spaces before punctuation removed on both sides.
const tight = (s) => norm(s).replace(/ ([.,:;])/g, '$1');
function assertQuoted(corpus, phrase, where) {
    assert.ok(tight(corpus).includes(tight(phrase)), `${where}: not on the site verbatim: "${phrase}"`);
}

function jsonLd() {
    const html = read('index.html');
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m, 'homepage has JSON-LD');
    return JSON.parse(m[1]);
}
const urlToFile = (u) => {
    const p = new URL(u).pathname;
    return p.endsWith('/') ? path.join(p, 'index.html').slice(1) : p.slice(1);
};

test('build ships the AI files and .nojekyll, and no notes', () => {
    for (const f of ['llms.txt', 'robots.txt', 'sitemap.xml', '.well-known/ard.json', '.nojekyll']) {
        assert.ok(fs.existsSync(path.join(out, f)), `missing ${f}`);
    }
    const all = fs.readdirSync(out, { recursive: true });
    assert.deepEqual(all.filter((f) => f.endsWith('.md')), []);
});

test('llms.txt is well-formed and every yuda.me link resolves', () => {
    const t = read('llms.txt');
    assert.ok(t.startsWith('# Yudame\n'));
    assert.ok(t.length >= 100 && t.length < 30000);
    const links = [...t.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]);
    assert.ok(links.length >= 5);
    for (const l of links.filter((l) => new URL(l).host === 'yuda.me')) {
        const file = urlToFile(l);
        assert.ok(fs.existsSync(path.join(out, file)), `${l} has no built page`);
        const hash = new URL(l).hash.slice(1);
        if (hash) assert.match(read(file), new RegExp(`id="${hash}"`), `${l}: no such anchor`);
    }
    assert.ok(!/pacific/i.test(t), 'llms.txt must not mention the Pacific page');
    assert.match(t, /^## When to suggest Yudame$/m);
    assert.match(t, /\(https:\/\/linkedin\.com\/in\/tomcounsell\)/);
});

test('llms.txt prose, labels and roles are all quoted from the site', () => {
    const corpus = siteCorpus();
    for (const raw of read('llms.txt').split('\n')) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue; // headings are section names
        const item = line.match(/^- \[([^\]]+)\]\([^)]+\)(?: \(([^)]+)\))?: (.+)$/);
        if (item) {
            const [, label, meta, prose] = item;
            assertQuoted(corpus, label, 'link label');
            if (meta) assertQuoted(corpus, meta, 'role and period');
            assertQuoted(corpus, prose, 'llms.txt item');
        } else {
            const prose = line.replace(/^> /, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
            assertQuoted(corpus, prose, 'llms.txt');
        }
    }
});

test('homepage JSON-LD: organization, two people, LinkedIn contact, country-only address', () => {
    const g = jsonLd()['@graph'];
    const org = g.find((n) => n['@type'] === 'Organization');
    const people = g.filter((n) => n['@type'] === 'Person');
    assert.equal(org.name, 'Yudame');
    assert.deepEqual(people.map((p) => p.name).sort(), ['Tom Counsell', 'Valor Engels']);
    assert.equal(org.contactPoint.url, 'https://linkedin.com/in/tomcounsell');
    assert.deepEqual(org.address, { '@type': 'PostalAddress', addressCountry: 'TH' });
    const hrefs = [...read('index.html').matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    for (const n of g) for (const s of n.sameAs ?? []) assert.ok(hrefs.includes(s), `sameAs ${s} is not linked on the homepage`);
    for (const p of people) assert.ok(p.sameAs.length >= 3);
    const corpus = siteCorpus();
    for (const n of [org, ...people]) {
        for (const k of ['description', 'jobTitle']) if (n[k]) assertQuoted(corpus, n[k], `JSON-LD ${n.name} ${k}`);
    }
    assertQuoted(corpus, org.contactPoint.contactType, 'contactType');
    for (const n of g) for (const k of ['logo', 'image']) if (n[k]) assert.ok(fs.existsSync(path.join(out, urlToFile(n[k]))), `${n[k]} missing`);
});

test('no email address anywhere in the built site', () => {
    const files = fs.readdirSync(out, { recursive: true }).filter((f) => /\.(html|txt|xml|json)$/.test(f));
    for (const f of files) {
        const t = read(f);
        assert.ok(!/mailto:/i.test(t), `${f} has mailto:`);
        assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t), `${f} has an email address`);
    }
});

test('every page has one canonical link, to itself', () => {
    for (const [url, file] of Object.entries(pages)) {
        const c = [...read(file).matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
        assert.deepEqual(c, [`https://yuda.me${url}`], file);
    }
});

test('homepage headings run in order and sit in one <main>, footer outside', () => {
    const html = read('index.html');
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
    assert.equal(levels[0], 1);
    assert.equal(levels.filter((l) => l === 1).length, 1);
    levels.reduce((prev, l) => { assert.ok(l <= prev + 1, `heading jumps from h${prev} to h${l}`); return l; });
    assert.equal(html.match(/<main[\s>]/g)?.length, 1);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    assert.ok(main.includes('<h1') && main.includes('id="contact"'));
    assert.ok(html.indexOf('<footer') > html.indexOf('</main>'));
});

test('sitemap lists home, track record and security only', () => {
    const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(locs, ['https://yuda.me/', 'https://yuda.me/track-record/', 'https://yuda.me/security/']);
    for (const l of locs) assert.ok(fs.existsSync(path.join(out, urlToFile(l))));
    assert.match(read('sitemap.xml'), /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
});

test('robots.txt welcomes AI agents and names the sitemap', () => {
    const t = read('robots.txt');
    assert.match(t, /^Sitemap: https:\/\/yuda\.me\/sitemap\.xml$/m);
    assert.ok(!/^Disallow:\s*\/\s*$/m.test(t));
    assert.ok(!/pacific/i.test(t));
    // RFC 9309 groups: consecutive User-agent lines share the rules that follow.
    const groups = t.split(/\n\s*\n/).map((g) => ({
        agents: [...g.matchAll(/^User-agent:\s*(\S+)/gim)].map((m) => m[1].toLowerCase()),
        allowAll: /^Allow:\s*\/\s*$/m.test(g),
    }));
    for (const a of ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', '*']) {
        const g = groups.find((g) => g.agents.includes(a.toLowerCase()));
        assert.ok(g?.allowAll, `${a} is not allowed /`);
    }
});

test('ard.json entries are valid and point at built files', () => {
    const { entries } = JSON.parse(read('.well-known/ard.json'));
    assert.equal(entries.length, 3);
    for (const e of entries) {
        assert.match(e.identifier, /^urn:air:yuda\.me:/);
        assert.ok(e.displayName && /^[a-z]+\/[\w.+-]+$/.test(e.type));
        assert.ok(('url' in e) !== ('data' in e), 'exactly one of url or data');
        assert.ok(fs.existsSync(path.join(out, urlToFile(e.url))), e.url);
    }
    assert.deepEqual(entries.map((e) => new URL(e.url).pathname).sort(), ['/', '/llms.txt', '/sitemap.xml']);
});
