import assert from 'node:assert/strict';
import { access, readFile, glob } from 'node:fs/promises';
import path from 'node:path';

const tools = JSON.parse(await readFile('data/tools.json', 'utf8'));
const procedures = JSON.parse(await readFile('data/procedures/procedures.json', 'utf8'));
const index = JSON.parse(await readFile('data/search-index.json', 'utf8'));
const errors = [];
const localTargets = new Set();

for (const tool of tools.filter(item => item.status === 'active')) {
  localTargets.add(tool.url.replace(/^\//, ''));
}
for (const procedure of procedures) {
  assert.match(procedure.sourceUrl, /^https:\/\//, 'Procedure URL must use HTTPS: ' + procedure.id);
  assert.ok(procedure.title && procedure.description, 'Procedure must have searchable title and description: ' + procedure.sourceUrl);
}
for await (const file of glob('**/*.html', { exclude: ['node_modules/**'] })) {
  const html = await readFile(file, 'utf8');
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  for (const match of markup.matchAll(/(?:href|src)=["']([^"'#]+)["']/g)) {
    const ref = match[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(ref) || ref.includes('${')) continue;
    const clean = ref.split('?')[0];
    const target = clean.startsWith('/tools-dz/')
      ? clean.replace(/^\/tools-dz\//, '')
      : clean.startsWith('/') ? clean.replace(/^\//, '')
      : path.normalize(path.join(path.dirname(file), clean));
    localTargets.add(target);
  }
}
const externalResults = await Promise.all(procedures.map(async procedure => {
  try {
    const response = await fetch(procedure.sourceUrl, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000)
    });
    if (response.status === 405 || response.status === 501) {
      const fallback = await fetch(procedure.sourceUrl, { redirect: 'follow', signal: AbortSignal.timeout(10_000) });
      return { url: procedure.sourceUrl, status: fallback.status };
    }
    return { url: procedure.sourceUrl, status: response.status };
  } catch (error) {
    return { url: procedure.sourceUrl, error: error.name || 'network-error' };
  }
}));
for (const result of externalResults) {
  if (result.status === 404 || result.status === 410) errors.push('Broken external procedure link (' + result.status + '): ' + result.url);
}

for (const target of localTargets) {
  try { await access(target); }
  catch { errors.push('Missing local link target: ' + target); }
}
assert.equal(index.tools.length, tools.length, 'Search index must include every tool');
assert.equal(index.procedures.length, procedures.length, 'Search index must include every procedure');
assert.deepEqual(errors, [], errors.join('\n'));
const inconclusive = externalResults.filter(item =>
  item.error || item.status === 403 || item.status === 429 || item.status >= 500
).length;

console.log(
  'Search links: ' + localTargets.size + ' local targets checked; '
  + procedures.length + ' external HTTPS links checked ('
  + inconclusive + ' inconclusive responses); search-index coverage passed.'
);
