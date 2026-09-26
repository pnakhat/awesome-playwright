import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {normalizeUrl, parseReadme, sortKey, validate} from './validate-readme.mjs';

const readme = entries => `# Awesome Test

## Contents

- [Tools](#tools)

## Tools

${entries.join('\n')}

## Contribute

- Not an entry, so it is ignored.
`;

const messages = markdown => validate(markdown).map(error => error.message);

test('the repository README passes', () => {
	const markdown = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
	assert.deepEqual(validate(markdown), []);
});

test('a well-formed list passes', () => {
	assert.deepEqual(validate(readme([
		'- [@alpha/core](https://github.com/a/alpha) - Does alpha things.',
		'- [Beta](https://github.com/b/beta) - Does beta things.',
		'- [gamma-tool](https://example.com/gamma) - Does gamma things.',
	])), []);
});

test('parses entries per section and skips Contents and Contribute', () => {
	const sections = parseReadme(readme(['- [Alpha](https://example.com/a) - Alpha.']));
	assert.deepEqual(sections.map(section => section.title), ['Contents', 'Tools', 'Contribute']);
	assert.equal(sections[0].entries.length, 0);
	assert.equal(sections[2].entries.length, 0);
	assert.deepEqual(sections[1].entries[0], {
		name: 'Alpha',
		url: 'https://example.com/a',
		description: 'Alpha.',
		line: 9,
	});
});

test('reports entries out of alphabetical order', () => {
	assert.deepEqual(messages(readme([
		'- [Zeta](https://example.com/z) - Zeta.',
		'- [alpha](https://example.com/a) - Alpha.',
	])), ['"alpha" should come before "Zeta" in Tools (alphabetical order).']);
});

test('ordering ignores case, a leading @ and separators', () => {
	assert.equal(sortKey('@Scope/Some-Tool_name'), 'scope some tool name');
	assert.deepEqual(validate(readme([
		'- [playwright-test-coverage](https://example.com/1) - One.',
		'- [Playwright Test for VSCode](https://example.com/2) - Two.',
		'- [@playwright/ui5](https://example.com/3) - Three.',
	])), []);
});

test('Language Support lists official entries first, each group sorted', () => {
	const section = entries => `## Language Support\n\n${entries.join('\n')}\n`;
	assert.deepEqual(validate(section([
		'- [Playwright](https://example.com/js) - Official Playwright.',
		'- [playwright-java](https://example.com/java) - Official port.',
		'- [playwright-go](https://example.com/go) - Community port.',
	])), []);
	assert.deepEqual(messages(section([
		'- [playwright-go](https://example.com/go) - Community port.',
		'- [playwright-java](https://example.com/java) - Official port.',
	])), ['"playwright-java" is official and should be listed before "playwright-go" in Language Support.']);
});

test('reports malformed list items', () => {
	assert.deepEqual(messages(readme([
		'- [Alpha](https://example.com/a) Missing dash.',
	])), ['List item does not match "- [Name](https://link) - Description.": - [Alpha](https://example.com/a) Missing dash.']);
});

test('reports descriptions without capital letter or final period', () => {
	assert.deepEqual(messages(readme([
		'- [Alpha](https://example.com/a) - lowercase start.',
		'- [Beta](https://example.com/b) - No period',
	])), [
		'"Alpha" description should start with a capital letter.',
		'"Beta" description should end with a period.',
	]);
});

test('reports insecure, shortened and tracked links', () => {
	assert.deepEqual(messages(readme([
		'- [Alpha](http://example.com/a) - Alpha.',
		'- [Beta](https://git.io/abc) - Beta.',
		'- [Gamma](https://example.com/g?utm_source=list) - Gamma.',
	])), [
		'"Alpha" should use https: http://example.com/a',
		'"Beta" uses a URL shortener, link to the target directly: https://git.io/abc',
		'"Gamma" has a tracking parameter "utm_source": https://example.com/g?utm_source=list',
	]);
});

test('reports duplicate URLs and names across sections', () => {
	const markdown = `## One

- [Alpha](https://github.com/org/alpha) - Alpha.

## Two

- [alpha](https://example.com/other) - Same name.
- [Beta](https://www.github.com/org/alpha/) - Same URL.
`;
	assert.deepEqual(messages(markdown), [
		'"alpha" is already listed on line 3.',
		'"Beta" links to the same URL as line 3.',
	]);
});

test('normalizeUrl ignores www, trailing slashes, fragments and case', () => {
	assert.equal(normalizeUrl('https://www.GitHub.com/Org/Repo/#readme'), 'github.com/org/repo');
	assert.equal(normalizeUrl('https://example.com/a?tab=x'), 'example.com/a?tab=x');
});

test('reports empty sections, trailing whitespace and a missing final newline', () => {
	assert.deepEqual(messages('## Empty\n\ntext  '), [
		'Section "Empty" has no entries.',
		'File should end with a newline.',
		'Line has trailing whitespace.',
	]);
});
