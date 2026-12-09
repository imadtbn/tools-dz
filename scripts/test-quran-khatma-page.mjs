import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const html = read('tools/quran-khatma-planner.html');
const css = read('assets/css/quran-khatma-planner.css');
const planner = read('assets/js/quran-khatma-planner.js');
const engine = read('assets/js/quran-khatma-engine.js');
const sitemap = read('sitemap.xml');
const sitemapHtml = read('pages/sitemap.html');
const tools = JSON.parse(read('data/tools.json'));
const sw = read('sw.js');

assert.match(html, /<html lang="ar" dir="rtl">/);
assert.match(html, /<meta name="viewport" content="width=device-width,initial-scale=1">/);
assert.match(html, /<meta name="robots" content="index,follow/);
assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/i);
assert.match(html, /<link rel="canonical" href="https:\/\/imadtbn\.github\.io\/tools-dz\/tools\/quran-khatma-planner\.html">/);
assert.equal((html.match(/<h1(?:\\s|>)/g) || []).length, 1);
assert.match(html, /quran-khatma-engine\.js/);
assert.match(html, /quran-khatma-planner\.js/);
assert.match(html, /quran-khatma-planner\.css/);

const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(schemaMatch, 'JSON-LD block exists');
const schema = JSON.parse(schemaMatch[1]);
const schemaTypes = schema['@graph'].map(item => item['@type']);
assert.ok(schemaTypes.includes('WebApplication'));
assert.ok(schemaTypes.includes('BreadcrumbList'));
assert.ok(schemaTypes.includes('FAQPage'));
const faqSchema = schema['@graph'].find(item => item['@type'] === 'FAQPage');
for (const question of faqSchema.mainEntity) {
  assert.ok(html.includes(question.name), 'FAQ question is visible: ' + question.name);
  assert.ok(html.includes(question.acceptedAnswer.text), 'FAQ answer is visible: ' + question.name);
}

const requiredIds = [...planner.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
for (const id of new Set(requiredIds)) {
  assert.match(html, new RegExp('id="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'), 'Missing UI element #' + id);
}

assert.match(css, /@media\s*\(max-width:\s*900px\)/);
assert.match(css, /@media\s*\(max-width:\s*600px\)/);
assert.match(css, /@media\s*\(max-width:\s*360px\)/);
assert.match(css, /@media\s+print/);
assert.match(css, /\.qkp-page\s*\{[^}]*overflow-x:\s*clip/s);
assert.match(planner, /beforeprint/);
assert.match(planner, /afterprint/);
assert.match(planner, /state\.visibleDays = state\.plan\.days/);
assert.match(planner, /localStorage\.setItem/);
assert.match(planner, /localStorage\.getItem/);
assert.match(planner, /navigator\.share/);
assert.match(planner, /window\.print\(\)/);
assert.match(engine, /function buildPlan/);

const entry = tools.find(item => item.id === 'quran-khatma-planner');
assert.ok(entry, 'Quran Khatma tool is registered');
assert.equal(entry.status, 'active');
assert.equal(entry.category, 'islamic');
assert.equal(entry.url, '/tools/quran-khatma-planner.html');
assert.ok(entry.relatedTools.includes('hijri-calendar'));
assert.ok(entry.relatedTools.includes('qibla-compass'));
assert.ok(sitemap.includes('https://imadtbn.github.io/tools-dz/tools/quran-khatma-planner.html'));
assert.ok(sitemapHtml.includes('../tools/quran-khatma-planner.html'));
assert.ok(sw.includes('./tools/quran-khatma-planner.html'));
assert.ok(sw.includes('./assets/js/quran-khatma-engine.js'));
assert.ok(sw.includes('./assets/js/quran-khatma-planner.js'));
assert.ok(sw.includes('./assets/css/quran-khatma-planner.css'));

console.log('Quran Khatma page: SEO, JSON-LD, UI hooks, responsive CSS, registry, sitemap and PWA checks passed.');
