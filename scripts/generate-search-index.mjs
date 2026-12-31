import { readFile, writeFile } from 'node:fs/promises';

const tools = JSON.parse(await readFile('data/tools.json', 'utf8'));
const categories = JSON.parse(await readFile('data/categories.json', 'utf8'));
const procedures = JSON.parse(await readFile('data/procedures/procedures.json', 'utf8'));
const categoriesById = new Map(categories.map(category => [category.id, category]));

const indexedTools = tools.map(tool => {
    const category = categoriesById.get(tool.category);
    if (!category) throw new Error('Unknown category for tool ' + tool.id + ': ' + tool.category);
    return {
        ...tool,
        categoryName: category.name,
        categoryDescription: category.description
    };
});

const index = {
    schemaVersion: 1,
    sources: {
        tools: 'data/tools.json',
        categories: 'data/categories.json',
        procedures: 'data/procedures/procedures.json'
    },
    counts: {
        tools: indexedTools.length,
        categories: categories.length,
        procedures: procedures.length
    },
    categories,
    tools: indexedTools,
    procedures
};

await writeFile('data/search-index.json', JSON.stringify(index, null, 2) + '\n');
console.log('Generated data/search-index.json: ' + indexedTools.length + ' tools, ' + categories.length + ' categories, ' + procedures.length + ' procedures.');
