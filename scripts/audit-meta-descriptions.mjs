import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUTPUT_DIR = path.join(ROOT, 'artifacts', 'seo-audit');
const BASE_URL = 'https://imadtbn.github.io/tools-dz/';
const MIN_RECOMMENDED = 110;
const MAX_RECOMMENDED = 180;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html') && !/^google[a-f0-9]+\\.html$/i.test(entry.name)) {
      files.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
  }
  return files;
}

function attributes(tag) {
  const result = {};
  const re = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const match of tag.matchAll(re)) result[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  return result;
}

function plainText(value = '') {
  return value.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ').trim();
}

function collectMeta(html) {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].map(match => attributes(match[0]));
}

function getMeta(meta, key, value) {
  return meta.filter(item => (item[key] || '').toLowerCase() === value.toLowerCase());
}

function canonicalLinks(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map(match => attributes(match[0]))
    .filter(item => (item.rel || '').toLowerCase().split(/\s+/).includes('canonical'));
}

function jsonLd(html) {
  const blocks = [...html.matchAll(/<script\b(?=[^>]*type\s*=\s*["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  const descriptions = [];
  const errors = [];
  for (let i = 0; i < blocks.length; i++) {
    try {
      const parsed = JSON.parse(blocks[i][1].trim());
      const visit = value => {
        if (!value || typeof value !== 'object') return;
        if (typeof value.description === 'string' && value.description.trim()) descriptions.push(value.description.trim());
        if (Array.isArray(value)) value.forEach(visit);
        else Object.values(value).forEach(visit);
      };
      visit(parsed);
    } catch (error) {
      errors.push('JSON-LD block ' + (i + 1) + ': ' + error.message);
    }
  }
  return { count: blocks.length, descriptions, errors };
}

function csvCell(value) {
  const text = String(value ?? '');
  return '"' + text.replace(/"/g, '""') + '"';
}

const toolData = JSON.parse(await readFile(path.join(ROOT, 'data/tools.json'), 'utf8'));
const categoryData = JSON.parse(await readFile(path.join(ROOT, 'data/categories.json'), 'utf8'));
const categoryNames = new Map(categoryData.map(item => [item.id, item.name || item.title || item.id]));
const toolsByPath = new Map(toolData.map(item => [item.url.replace(/^\//, ''), item]));
const sitemapText = await readFile(path.join(ROOT, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemapText.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(match => match[1]);
const sitemapPaths = new Set(sitemapUrls.map(url => {
  try { const relative = new URL(url).pathname.replace(/^\/tools-dz\//, ''); return relative || 'index.html'; }
  catch { return ''; }
}));

const pages = [];
for (const file of (await walk(ROOT)).sort()) {
  const html = await readFile(path.join(ROOT, file), 'utf8');
  const meta = collectMeta(html);
  const descriptions = getMeta(meta, 'name', 'description').map(item => item.content || '');
  const og = getMeta(meta, 'property', 'og:description').map(item => item.content || '');
  const twitter = getMeta(meta, 'name', 'twitter:description').map(item => item.content || '');
  const robots = [...getMeta(meta, 'name', 'robots'), ...getMeta(meta, 'name', 'googlebot')]
    .map(item => item.content || '').join(' ');
  const canonical = canonicalLinks(html);
  const title = plainText((html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i) || [])[1] || '');
  const h1 = plainText((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/i) || [])[1] || '');
  const ld = jsonLd(html);
  const description = descriptions[0] || '';
  const noindex = /\bnoindex\b/i.test(robots);
  const excluded = ['404.html', 'offline.html'].includes(file);
  const tool = toolsByPath.get(file);
  const category = tool ? (categoryNames.get(tool.category) || tool.category) : (file.startsWith('tools/') ? 'صفحة أدوات/تصنيف' : 'صفحة عامة');
  const issues = [];
  const warnings = [];

  if (!excluded && !noindex && descriptions.length === 0) issues.push('missing-meta-description');
  if (descriptions.length > 1) issues.push('multiple-meta-descriptions');
  if (!excluded && !noindex && canonical.length === 0) issues.push('missing-canonical');
  if (canonical.length > 1) issues.push('multiple-canonicals');
  if (!title) issues.push('missing-title');
  if (!h1) warnings.push('missing-h1');
  if (description && [...description].length < MIN_RECOMMENDED) warnings.push('description-short');
  if (description && [...description].length > MAX_RECOMMENDED) warnings.push('description-long');
  if (!og.length) warnings.push('missing-og-description');
  if (og.length > 1) issues.push('multiple-og-descriptions');
  if (!twitter.length) warnings.push('missing-twitter-description');
  if (twitter.length > 1) issues.push('multiple-twitter-descriptions');
  if (ld.errors.length) issues.push('invalid-json-ld');
  if (!ld.descriptions.length) warnings.push('missing-jsonld-description');
  if (description && og[0] && description.trim() !== og[0].trim()) warnings.push('og-description-mismatch');
  if (description && twitter[0] && description.trim() !== twitter[0].trim()) warnings.push('twitter-description-mismatch');
  if (description && h1 && !description.toLowerCase().includes(h1.toLowerCase()) && !h1.toLowerCase().includes(description.toLowerCase().slice(0, 24))) warnings.push('review-description-h1-relevance');
  if (!sitemapPaths.has(file)) warnings.push('not-in-sitemap');

  pages.push({
    path: file, url: BASE_URL + file, pageType: tool ? 'tool' : (file.startsWith('pages/') ? 'content-page' : 'site-page'),
    category, toolId: tool?.id || '', toolStatus: tool?.status || '',
    title, h1, description, descriptionLength: [...description].length,
    descriptionCount: descriptions.length, ogDescription: og[0] || '', ogCount: og.length,
    twitterDescription: twitter[0] || '', twitterCount: twitter.length,
    canonical: canonical[0]?.href || '', canonicalCount: canonical.length,
    robots, noindex, inSitemap: sitemapPaths.has(file), jsonLdBlocks: ld.count,
    jsonLdDescriptionCount: ld.descriptions.length, jsonLdErrors: ld.errors.join(' | '),
    issues, warnings
  });
}

const duplicates = new Map();
for (const page of pages) {
  const key = page.description.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  if (!key) continue;
  if (!duplicates.has(key)) duplicates.set(key, []);
  duplicates.get(key).push(page.path);
}
for (const group of duplicates.values()) {
  if (group.length > 1) for (const page of pages.filter(item => group.includes(item.path))) page.warnings.push('duplicate-description:' + group.length);
}

const indexable = pages.filter(page => !page.noindex && !['404.html', 'offline.html'].includes(page.path));
const tools = pages.filter(page => page.pageType === 'tool');
const counts = {
  htmlPages: pages.length,
  indexablePages: indexable.length,
  noindexPages: pages.filter(page => page.noindex).length,
  toolPages: tools.length,
  activeToolsInRegistry: toolData.filter(item => item.status === 'active').length,
  sitemapUrls: sitemapUrls.length,
  pagesMissingFromSitemap: pages.filter(page => !page.inSitemap && !page.noindex && !['404.html', 'offline.html'].includes(page.path)).length,
  missingDescriptions: pages.filter(page => page.issues.includes('missing-meta-description')).length,
  multipleDescriptions: pages.filter(page => page.issues.includes('multiple-meta-descriptions')).length,
  shortDescriptions: pages.filter(page => page.warnings.includes('description-short')).length,
  longDescriptions: pages.filter(page => page.warnings.includes('description-long')).length,
  duplicateDescriptionGroups: [...duplicates.values()].filter(group => group.length > 1).length,
  missingOgDescriptions: pages.filter(page => page.warnings.includes('missing-og-description')).length,
  missingTwitterDescriptions: pages.filter(page => page.warnings.includes('missing-twitter-description')).length,
  missingCanonicals: pages.filter(page => page.issues.includes('missing-canonical')).length,
  multipleCanonicals: pages.filter(page => page.issues.includes('multiple-canonicals')).length,
  malformedJsonLdPages: pages.filter(page => page.issues.includes('invalid-json-ld')).length
};

await mkdir(OUTPUT_DIR, { recursive: true });
await writeFile(path.join(OUTPUT_DIR, 'meta-description-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl: BASE_URL, thresholds: { recommendedMinCharacters: MIN_RECOMMENDED, recommendedMaxCharacters: MAX_RECOMMENDED }, counts, pages }, null, 2) + '\n');
const columns = ['path','url','pageType','category','toolId','toolStatus','title','h1','description','descriptionLength','descriptionCount','ogDescription','ogCount','twitterDescription','twitterCount','canonical','canonicalCount','robots','noindex','inSitemap','jsonLdBlocks','jsonLdDescriptionCount','jsonLdErrors','issues','warnings'];
const csv = [columns.join(','), ...pages.map(page => columns.map(column => csvCell(Array.isArray(page[column]) ? page[column].join('; ') : page[column])).join(','))].join('\n') + '\n';
await writeFile(path.join(OUTPUT_DIR, 'meta-description-audit.csv'), csv);
console.log('SEO metadata audit completed: ' + JSON.stringify(counts));
console.log('Reports: artifacts/seo-audit/meta-description-audit.json and .csv');

const blocking = pages.filter(page => page.issues.length > 0);
if (blocking.length) {
  console.error('Blocking metadata errors found on ' + blocking.length + ' HTML page(s).');
  process.exitCode = 1;
}
