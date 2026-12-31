import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const window = {};
const source = await readFile('assets/js/search.js', 'utf8');
vm.runInNewContext(source, { window });
const engine = window.ToolsDZSearchEngine;
assert.ok(engine, 'Search engine API should be exposed for regression tests');

const tools = JSON.parse(await readFile('data/tools.json', 'utf8'));
const procedures = JSON.parse(await readFile('data/procedures/procedures.json', 'utf8'));
const top = query => engine.rankResults(tools, procedures, query, 12)[0];
const hasTool = (query, id) => engine.rankResults(tools, procedures, query, 12)
    .some(result => result.type === 'tool' && result.item.id === id);
const hasProcedure = (query, urlPart) => engine.rankResults(tools, procedures, query, 12)
    .some(result => result.type === 'procedure' && result.item.sourceUrl.includes(urlPart));

assert.equal(engine.normalize('إِدَارَة'), 'اداره', 'Arabic hamza and diacritics should normalize');
assert.equal(engine.normalize('مُحَوِّل الوَحَدَات'), 'محول الوحدات', 'Arabic diacritics should be removed');
assert.equal(engine.normalize('Électricité'), 'electricite', 'Latin accents should normalize');
assert.ok(engine.highlightText('salary calculator', 'salary').includes('<mark class="search-highlight">salary</mark>'));
assert.equal(engine.highlightText('<script>', 'missing'), '&lt;script&gt;');
assert.ok(Array.isArray(engine.getSuggestions(tools, procedures, 'salary')));

assert.equal(top('حاسبة السعرات').item.id, 'calorie-calculator', 'Exact title should rank first');
assert.equal(top('راتب').item.id, 'salary-calculator', 'Arabic salary query should find salary calculator');
assert.equal(top('salaire').item.id, 'salary-calculator', 'French salary query should find salary calculator');
assert.equal(top('salary').item.id, 'salary-calculator', 'English salary query should find salary calculator');
assert.ok(hasTool('تقاعد', 'retirement-calculator'), 'Arabic retirement query should find retirement calculator');
assert.ok(hasTool('retraite', 'retirement-calculator'), 'French retirement query should find retirement calculator');
assert.ok(hasTool('pension', 'retirement-calculator'), 'Pension query should find retirement calculator');
assert.ok(hasProcedure('train', 'sntf-trains.html'), 'English train query should find SNTF train guide');
assert.ok(hasProcedure('universite', 'mesrs.dz.html') || hasProcedure('universite', 'progres.mesrs.html'), 'French university query should find university services');
assert.ok(hasProcedure('facture', 'facteur.html'), 'French invoice query should find bill payment services');
assert.ok(hasProcedure('awlyaa', 'awlyaa-education.html'), 'Platform alias should find parents portal');

const typoFixture = [{ id: 'salary-fixture', name: 'Salary calculator', description: 'Calculate net pay', keywords: ['salary'], status: 'active' }];
assert.equal(engine.rankResults(typoFixture, [], 'salari', 5)[0].item.id, 'salary-fixture', 'One-character typo should be tolerated');
assert.equal(engine.rankResults(tools, procedures, '', 12).length, 0, 'Empty query should return no results');
assert.ok(engine.rankResults(tools, procedures, 'راتب', 1).length <= 1, 'Result limit should be respected');

console.log('Search engine: normalization, Arabic/French/English synonyms, typo tolerance, ranking and result limits passed.');
