import { readFile, writeFile, access } from 'node:fs/promises';

const base = 'https://imadtbn.github.io/tools-dz/';
const tools = JSON.parse(await readFile('data/tools.json', 'utf8'));
const activeTools = tools.filter(tool => tool.status === 'active');
const staticPages = [
  ['', '1.0', 'الرئيسية'],
  ['pages/tools.html', '0.9', 'جميع الأدوات'],
  ['pages/categories.html', '0.8', 'التصنيفات'],
  ['pages/procedures.html', '0.9', 'منصات وخدمات رقمية'],
  ['pages/about.html', '0.5', 'حول المنصة'],
  ['pages/contact.html', '0.4', 'اتصل بنا'],
  ['pages/privacy.html', '0.3', 'سياسة الخصوصية'],
  ['pages/terms.html', '0.3', 'شروط الاستخدام'],
  ['pages/disclaimer.html', '0.3', 'إخلاء المسؤولية'],
  ['pages/sitemap.html', '0.7', 'خريطة الموقع']
];

const entries = [
  ...staticPages.map(([path, priority]) => [path, priority]),
  ...activeTools.map(tool => [tool.url.replace(/^\//, ''), tool.featured ? '0.9' : '0.8'])
];
const paths = entries.map(([path]) => path);
const duplicates = paths.filter((path, index) => paths.indexOf(path) !== index);
if (duplicates.length) throw new Error('Duplicate sitemap paths: ' + [...new Set(duplicates)].join(', '));

for (const pagePath of paths) {
  try {
    await access(pagePath || 'index.html');
  } catch {
    throw new Error('Sitemap points to a missing local page: ' + (pagePath || 'index.html'));
  }
}

const urls = entries.map(([pagePath, priority]) =>
  '  <url>\n    <loc>' + base + pagePath + '</loc>\n    <priority>' + priority + '</priority>\n  </url>'
).join('\n');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls + '\n</urlset>\n';
await writeFile('sitemap.xml', xml);

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const staticItems = staticPages.map(([path, , name]) => ({ path, name }));
const toolItems = activeTools.map(tool => ({ path: tool.url.replace(/^\//, ''), name: tool.name, category: tool.category }));
const renderGroup = (id, title, icon, items) => {
  if (!items.length) return '';
  const links = items.map(item => {
    const href = item.path ? '../' + item.path : '../index.html';
    return '        <li><a href="' + escapeHtml(href) + '"><i class="fa-solid fa-toolbox" aria-hidden="true"></i><span>' + escapeHtml(item.name) + '</span></a></li>';
  }).join('\n');
  return '    <section class="sitemap-group" aria-labelledby="generated-' + id + '">' +
    '<h2 id="generated-' + id + '"><i class="fa-solid ' + icon + '" aria-hidden="true"></i>' + title +
    '<span class="sitemap-stat">' + items.length + '</span></h2><ul class="sitemap-list">\n' + links +
    '\n    </ul></section>';
};
const generated = [
  renderGroup('pages', 'الصفحات الرئيسية والتعريفية', 'fa-compass', staticItems),
  renderGroup('islamic', 'أدوات العبادات والقرآن', 'fa-book-quran', toolItems.filter(item => item.category === 'islamic')),
  renderGroup('tools', 'الأدوات والحاسبات الرقمية', 'fa-screwdriver-wrench', toolItems.filter(item => !['health', 'islamic'].includes(item.category))),
  renderGroup('health', 'الأدوات الصحية', 'fa-heart-pulse', toolItems.filter(item => item.category === 'health'))
].filter(Boolean).join('\n');
const sitemapPage = await readFile('pages/sitemap.html', 'utf8');
const start = '<!-- GENERATED-SITEMAP-LINKS:START -->';
const end = '<!-- GENERATED-SITEMAP-LINKS:END -->';
if (!sitemapPage.includes(start) || !sitemapPage.includes(end)) {
  throw new Error('Missing generated sitemap markers in pages/sitemap.html');
}
const startIndex = sitemapPage.indexOf(start);
const endIndex = sitemapPage.indexOf(end, startIndex + start.length);
if (endIndex < 0) throw new Error('Invalid generated sitemap marker order');
const updatedPage = sitemapPage.slice(0, startIndex + start.length) + '\n' + generated + '\n    ' + sitemapPage.slice(endIndex);
await writeFile('pages/sitemap.html', updatedPage);
console.log('Generated sitemap.xml and static HTML discovery links for ' + entries.length + ' verified URLs.');
