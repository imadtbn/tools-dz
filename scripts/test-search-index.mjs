import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const [tools, categories, procedures, index] = await Promise.all([
    readFile('data/tools.json', 'utf8').then(JSON.parse),
    readFile('data/categories.json', 'utf8').then(JSON.parse),
    readFile('data/procedures/procedures.json', 'utf8').then(JSON.parse),
    readFile('data/search-index.json', 'utf8').then(JSON.parse)
]);

assert.equal(index.schemaVersion, 1, 'Search index schema version should be supported');
assert.deepEqual(index.counts, {
    tools: tools.length,
    categories: categories.length,
    procedures: procedures.length
}, 'Generated index counts should match all source datasets');
assert.equal(index.tools.length, tools.length, 'Every tool must be indexed');
assert.equal(index.procedures.length, procedures.length, 'Every procedure must be indexed');
assert.equal(index.categories.length, categories.length, 'Every category must be indexed');

const categoryById = new Map(categories.map(category => [category.id, category]));
for (const tool of tools) {
    const indexed = index.tools.find(item => item.id === tool.id);
    assert.ok(indexed, 'Missing tool in search index: ' + tool.id);
    const category = categoryById.get(tool.category);
    assert.ok(category, 'Missing source category for tool: ' + tool.id);
    assert.equal(indexed.categoryName, category.name, 'Category name should be copied into tool index: ' + tool.id);
    assert.equal(indexed.categoryDescription, category.description, 'Category description should be copied into tool index: ' + tool.id);
    assert.equal(indexed.url, tool.url, 'Indexed tool URL should match source: ' + tool.id);
}
for (const procedure of procedures) {
    assert.ok(index.procedures.some(item => item.sourceUrl === procedure.sourceUrl), 'Missing procedure URL in index: ' + procedure.sourceUrl);
}

const window = {};
vm.runInNewContext(await readFile('assets/js/search.js', 'utf8'), { window });
const engine = window.ToolsDZSearchEngine;
const categoryMatch = engine.rankResults(index.tools, index.procedures, 'المالية', 12);
assert.ok(categoryMatch.some(result => result.type === 'tool' && result.item.categoryName === 'المالية'),
    'Category names should be searchable through the central index');
const allToolIds = new Set(index.tools.map(item => item.id));
assert.equal(allToolIds.size, tools.length, 'Tool IDs should remain unique in the index');
console.log('Search index: source coverage, category enrichment, URLs and category search passed.');
