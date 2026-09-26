#!/usr/bin/env node
// Checks the README for list conventions that awesome-lint does not cover:
// alphabetical ordering, link hygiene and duplicate entries.

import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const ENTRY = /^- \[(?<name>[^\]]+)\]\((?<url>[^)\s]+)\) - (?<description>.+)$/;
const SHORTENERS = new Set(['git.io', 'bit.ly', 'goo.gl', 't.co', 'tinyurl.com', 'ow.ly', 'buff.ly']);
const TRACKING_PARAMS = /^(utm_[a-z]+|ref|referrer|fbclid|gclid)$/i;

// Sections that are not lists of projects.
const SKIPPED_SECTIONS = new Set(['Contents', 'Contribute']);

// Sections where official entries are listed first, then the rest; each group is alphabetical.
const OFFICIAL_FIRST_SECTIONS = new Set(['Language Support']);

export function sortKey(name) {
	return name
		.toLowerCase()
		.replace(/^@/, '')
		.replace(/[-_/.\s]+/g, ' ')
		.trim();
}

export function normalizeUrl(url) {
	try {
		const parsed = new URL(url);
		parsed.hash = '';
		const path = parsed.pathname.replace(/\/+$/, '');
		return `${parsed.hostname.replace(/^www\./, '')}${path}${parsed.search}`.toLowerCase();
	} catch {
		return url.toLowerCase();
	}
}

export function parseReadme(markdown) {
	const sections = [];
	let current;
	markdown.split('\n').forEach((line, index) => {
		const heading = /^## (?<title>.+)$/.exec(line);
		if (heading) {
			current = {title: heading.groups.title.trim(), line: index + 1, entries: [], stray: []};
			sections.push(current);
			return;
		}

		if (!current || SKIPPED_SECTIONS.has(current.title) || !line.startsWith('- ')) {
			return;
		}

		const match = ENTRY.exec(line);
		if (match) {
			current.entries.push({...match.groups, line: index + 1});
		} else {
			current.stray.push({text: line, line: index + 1});
		}
	});
	return sections;
}

function checkUrl(entry, errors) {
	let parsed;
	try {
		parsed = new URL(entry.url);
	} catch {
		errors.push({line: entry.line, message: `"${entry.name}" has an invalid URL: ${entry.url}`});
		return;
	}

	if (parsed.protocol !== 'https:') {
		errors.push({line: entry.line, message: `"${entry.name}" should use https: ${entry.url}`});
	}

	if (SHORTENERS.has(parsed.hostname.replace(/^www\./, ''))) {
		errors.push({line: entry.line, message: `"${entry.name}" uses a URL shortener, link to the target directly: ${entry.url}`});
	}

	for (const key of parsed.searchParams.keys()) {
		if (TRACKING_PARAMS.test(key)) {
			errors.push({line: entry.line, message: `"${entry.name}" has a tracking parameter "${key}": ${entry.url}`});
		}
	}
}

function checkDescription(entry, errors) {
	const {description} = entry;
	if (!/^[A-Z0-9@`"]/.test(description)) {
		errors.push({line: entry.line, message: `"${entry.name}" description should start with a capital letter.`});
	}

	if (!/[.!?)]$/.test(description)) {
		errors.push({line: entry.line, message: `"${entry.name}" description should end with a period.`});
	}

	if (/\s{2,}|\s$/.test(description)) {
		errors.push({line: entry.line, message: `"${entry.name}" description has extra whitespace.`});
	}
}

function checkOrder(section, errors) {
	const official = OFFICIAL_FIRST_SECTIONS.has(section.title);
	const group = entry => (official && entry.description.startsWith('Official') ? 0 : 1);

	for (let i = 1; i < section.entries.length; i++) {
		const previous = section.entries[i - 1];
		const entry = section.entries[i];
		if (group(previous) < group(entry)) {
			continue;
		}

		if (group(previous) > group(entry)) {
			errors.push({line: entry.line, message: `"${entry.name}" is official and should be listed before "${previous.name}" in ${section.title}.`});
			continue;
		}

		if (sortKey(previous.name) > sortKey(entry.name)) {
			errors.push({line: entry.line, message: `"${entry.name}" should come before "${previous.name}" in ${section.title} (alphabetical order).`});
		}
	}
}

export function validate(markdown) {
	const errors = [];
	const sections = parseReadme(markdown);
	const seenUrls = new Map();
	const seenNames = new Map();

	if (!markdown.endsWith('\n')) {
		errors.push({line: markdown.split('\n').length, message: 'File should end with a newline.'});
	}

	markdown.split('\n').forEach((line, index) => {
		if (/[ \t]+$/.test(line)) {
			errors.push({line: index + 1, message: 'Line has trailing whitespace.'});
		}
	});

	for (const section of sections) {
		if (SKIPPED_SECTIONS.has(section.title)) {
			continue;
		}

		if (section.entries.length === 0 && section.stray.length === 0) {
			errors.push({line: section.line, message: `Section "${section.title}" has no entries.`});
		}

		for (const stray of section.stray) {
			errors.push({line: stray.line, message: `List item does not match "- [Name](https://link) - Description.": ${stray.text}`});
		}

		for (const entry of section.entries) {
			checkUrl(entry, errors);
			checkDescription(entry, errors);

			const url = normalizeUrl(entry.url);
			if (seenUrls.has(url)) {
				errors.push({line: entry.line, message: `"${entry.name}" links to the same URL as line ${seenUrls.get(url)}.`});
			} else {
				seenUrls.set(url, entry.line);
			}

			const name = sortKey(entry.name);
			if (seenNames.has(name)) {
				errors.push({line: entry.line, message: `"${entry.name}" is already listed on line ${seenNames.get(name)}.`});
			} else {
				seenNames.set(name, entry.line);
			}
		}

		checkOrder(section, errors);
	}

	return errors.sort((a, b) => a.line - b.line);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const file = process.argv[2] ?? 'README.md';
	const errors = validate(readFileSync(file, 'utf8'));
	for (const {line, message} of errors) {
		console.error(`${file}:${line}  ${message}`);
	}

	if (errors.length > 0) {
		console.error(`\n${errors.length} problem${errors.length === 1 ? '' : 's'} found.`);
		process.exit(1);
	}

	console.log(`${file}: no problems found.`);
}
