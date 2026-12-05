import { readFile, access } from 'node:fs/promises';
import { glob } from 'node:fs/promises';
import path from 'node:path';

const errors = [];
const tools = JSON.parse(await readFile('data/tools.json', 'utf8'));
const categories = JSON.parse(await readFile('data/categories.json', 'utf8'));
const procedures = JSON.parse(await readFile('data/procedures/procedures.json', 'utf8'));
const categoryIds = new Set(categories.map(item => item.id));
const toolIds = new Set();
const required = ['id', 'slug', 'name', 'description', 'category', 'url', 'keywords', 'version', 'updatedAt', 'status', 'offlineReady', 'requiresNetwork', 'relatedTools', 'dataSources'];

for (const tool of tools) {
  for (const field of required) if (!(field in tool)) errors.push((tool.id || 'unknown') + ': missing ' + field);
  if (toolIds.has(tool.id)) errors.push('Duplicate tool id: ' + tool.id);
  toolIds.add(tool.id);
  if (!categoryIds.has(tool.category)) errors.push(tool.id + ': unknown category ' + tool.category);
  try { await access(tool.url.replace(/^\//, '')); } catch { errors.push(tool.id + ': missing page ' + tool.url); }
}

for (const tool of tools) {
  for (const id of tool.relatedTools) if (!toolIds.has(id)) errors.push(tool.id + ': unknown related tool ' + id);
}

for (const procedure of procedures) {
  if (!procedure.sourceUrl.startsWith('https://')) errors.push(procedure.id + ': source must use HTTPS');
  for (const id of procedure.relatedTools) if (!toolIds.has(id)) errors.push(procedure.id + ': unknown related tool ' + id);
}

const sitemap = await readFile('sitemap.xml', 'utf8');
const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => {
  const url = new URL(match[1]);
  return url.pathname.replace(/^\/tools-dz\//, '');
});
if (new Set(sitemapPaths).size !== sitemapPaths.length) errors.push('sitemap.xml: duplicate URLs');
for (const tool of tools.filter(tool => tool.status === 'active')) {
  const expected = tool.url.replace(/^\//, '');
  if (!sitemapPaths.includes(expected)) errors.push(tool.id + ': missing from sitemap');
}
for (const page of ['index.html', 'pages/tools.html', 'pages/categories.html', 'pages/procedures.html', 'pages/about.html', 'pages/contact.html', 'pages/privacy.html', 'pages/terms.html', 'pages/disclaimer.html', 'pages/sitemap.html']) {
  const expected = page === 'index.html' ? '' : page;
  if (!sitemapPaths.includes(expected)) errors.push(page + ': missing from sitemap');
}

const sitemapPage = await readFile('pages/sitemap.html', 'utf8');
if (!sitemapPage.includes('GENERATED-SITEMAP-LINKS:START') || !sitemapPage.includes('GENERATED-SITEMAP-LINKS:END')) {
  errors.push('pages/sitemap.html: missing generated static-link markers');
}
for (const tool of tools.filter(tool => tool.status === 'active')) {
  const href = '../' + tool.url.replace(/^\//, '');
  if (!sitemapPage.includes('href="' + href + '"')) errors.push(tool.id + ': missing static HTML discovery link');
}

for await (const filename of glob('**/*.html', { exclude: ['node_modules/**'] })) {
  if (/^google[a-f0-9]+\.html$/i.test(path.basename(filename))) continue;
  const html = await readFile(filename, 'utf8');
  if (!/<html[^>]+lang="ar"[^>]+dir="rtl"/.test(html)) errors.push(filename + ': missing Arabic RTL root');
  if (!/<link rel="canonical"/.test(html) && !['404.html', 'offline.html'].includes(filename)) errors.push(filename + ': missing canonical URL');

  // Ignore JavaScript-generated HTML fragments; validate literal document markup only.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  const refs = [...markup.matchAll(/(?:href|src)="([^"#]+)"/g)].map(match => match[1]);

  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(ref) || ref.includes('$' + '{')) continue;
    const clean = ref.split('?')[0];
    const target = clean.startsWith('/tools-dz/')
      ? clean.replace(/^\/tools-dz\//, '')
      : clean.startsWith('/') ? clean.replace(/^\//, '') : path.normalize(path.join(path.dirname(filename), clean));
    try { await access(target); } catch { errors.push(filename + ': broken local reference ' + ref); }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated ' + tools.length + ' tools, ' + categories.length + ' categories, ' + procedures.length + ' procedures, sitemap coverage and all HTML references.');
