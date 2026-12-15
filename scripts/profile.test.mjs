import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarize, chartAlt, breakdown } from './render-contributions.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const readme = read('README.md');
const data = JSON.parse(read('data/twigpine-contributions.json'));

test('the profile and the linked public contribution snapshot agree', () => {
  const summary = summarize(data);
  const { total } = summary;
  const date = new Date(data.generatedAt).toLocaleDateString('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  assert.ok(readme.includes(total + ' PRs merged · ' + data.reviews.count + ' reviewed'));
  assert.ok(readme.includes(data.reviews.sourceUrl));
  assert.ok(readme.includes('through ' + date));
  const alt = readme.match(/alt="(My \d+ merged Twigpine pull requests[^"]+)"/)?.[1];
  assert.equal(alt, chartAlt(summary));
  assert.ok(readme.includes('[Counts by repository and month](./data/README.md)'));
  assert.ok(read('data/README.md').replace(/\r\n/g, '\n').includes(breakdown(summary)));
});

test('all illustrative pull requests exist in the public merge data', () => {
  const merged = new Set(data.merged.map((pr) => pr.url));
  const examples = readme.match(/https:\/\/github\.com\/Twigpine\/[\w-]+\/pull\/\d+/g) ?? [];
  assert.ok(examples.length);
  for (const url of examples) assert.ok(merged.has(url), url);
});

test('profile images are local, self-contained SVGs with a static fallback', () => {
  const files = new Set(readme.match(/\.\/assets\/[\w-]+\.svg/g));
  assert.ok(files.has('./assets/coastal-train.svg'));
  for (const file of files) {
    const svg = read(file);
    assert.match(svg, /<svg\b[^>]*viewBox="/, file);
    assert.doesNotMatch(svg, /<(?:script|foreignObject|image)\b|@import|url\([^#]|href="(?!#)/i, file);
    if (svg.includes('@keyframes')) {
      assert.match(svg, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/, file);
    }
  }
  assert.equal(files.size, 8);
  const banner = read('assets/coastal-train.svg');
  assert.match(banner, /id="commuter" transform="translate\(\d+ \d+\)"/);
  assert.match(banner, /id="lettering"/);
  assert.match(banner, /@media \(prefers-color-scheme:light\)/);
});
