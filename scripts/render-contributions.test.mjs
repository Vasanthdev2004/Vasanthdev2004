import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarize, renderSvg, breakdown, chartAlt } from './render-contributions.mjs';

const snapshot = JSON.parse(
  readFileSync(new URL('../data/twigpine-contributions.json', import.meta.url), 'utf8'),
);
const clone = () => structuredClone(snapshot);
const repoLabels = {
  'Twigpine/zero': 'Zero',
  'Twigpine/openclaude': 'OpenClaude',
  'Twigpine/node': 'Node',
  'Twigpine/openlaunch': 'Openlaunch',
  'Twigpine/node-explorer': 'Node Explorer',
  'Twigpine/openclaude-skills': 'OpenClaude Skills',
};

test('verified snapshot reconciles totals, repository counts, and the last 30 days', () => {
  const summary = summarize(snapshot);
  assert.equal(summary.total, 246);
  assert.equal(summary.recent, 6);
  assert.equal(summary.repositories.length, 6);
  assert.deepEqual(Object.fromEntries(summary.repositories.map((repo) => [repo.name, repo.count])), {
    'Twigpine/zero': 180,
    'Twigpine/openclaude': 38,
    'Twigpine/node': 5,
    'Twigpine/openlaunch': 20,
    'Twigpine/node-explorer': 2,
    'Twigpine/openclaude-skills': 1,
  });
  assert.equal(
    summary.repositories.reduce((total, repo) => total + repo.count, 0),
    summary.total,
  );
});

test('cumulative timeline reaches each independently measured monthly boundary and final total', () => {
  const summary = summarize(snapshot);
  const cumulativeAt = (time) => summary.points.find((point) => point.time === Date.parse(time))?.value;
  assert.deepEqual(
    summary.months.map((month) => month.label),
    ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  );
  for (const [time, expected] of [
    ['2026-04-01T00:00:00Z', 0],
    ['2026-05-01T00:00:00Z', 34],
    ['2026-06-01T00:00:00Z', 40],
    ['2026-07-01T00:00:00Z', 134],
    ['2026-08-01T00:00:00Z', 168],
    ['2026-09-01T00:00:00Z', 184],
    ['2026-10-01T00:00:00Z', 200],
    ['2026-11-01T00:00:00Z', 237],
    ['2026-12-01T00:00:00Z', 245],
  ])
    assert.equal(cumulativeAt(time), expected, time);
  assert.deepEqual(summary.points.at(-1), { time: Date.parse(snapshot.generatedAt), value: 246 });
  for (let index = 1; index < summary.points.length; index++) {
    assert.ok(summary.points[index].time >= summary.points[index - 1].time, 'time cannot go backwards');
    assert.ok(
      summary.points[index].value >= summary.points[index - 1].value,
      'cumulative merges cannot decrease',
    );
  }
});

test('recent window includes its exact cutoff, excludes the preceding second, and rejects future merges', () => {
  // Relative to the snapshot, so a refreshed snapshot needs no edits here.
  const end = Date.parse(snapshot.generatedAt);
  const utc = (time) => new Date(time).toISOString().replace('.000Z', 'Z');
  const cutoff = end - 30 * 86_400_000;
  const data = {
    ...snapshot,
    repositories: [{ name: 'Twigpine/zero', url: 'https://github.com/Twigpine/zero', count: 3 }],
    merged: [utc(cutoff - 1000), utc(cutoff), snapshot.generatedAt].map((mergedAt, index) => ({
      repo: 'Twigpine/zero',
      number: index + 1,
      mergedAt,
      url: `https://github.com/Twigpine/zero/pull/${index + 1}`,
    })),
  };
  assert.equal(summarize(data).recent, 2);
  data.merged[2].mergedAt = utc(end + 1000);
  assert.throws(() => summarize(data));
});

test('summarizing unsorted input preserves the caller data and produces the same timeline', () => {
  const data = clone();
  data.merged.reverse();
  data.repositories.reverse();
  const before = structuredClone(data);
  const summary = summarize(data);
  assert.deepEqual(data, before);
  assert.deepEqual(summary, summarize(snapshot));
});

for (const repo of ['Twigpine/not-public', 'OtherOrg/zero']) {
  test(`rejects a repository outside the verified public allowlist: ${repo}`, () => {
    const data = clone();
    data.merged[0].repo = repo;
    data.merged[0].url = `https://github.com/${repo}/pull/${data.merged[0].number}`;
    assert.throws(() => summarize(data));
  });
}

test('rejects duplicate PRs, duplicate repository summaries, and mismatched counts', () => {
  const duplicatePr = clone();
  duplicatePr.merged.push(structuredClone(duplicatePr.merged[0]));
  duplicatePr.repositories.find((repo) => repo.name === duplicatePr.merged[0].repo).count++;
  assert.throws(() => summarize(duplicatePr));

  const duplicateRepo = clone();
  duplicateRepo.repositories.push(structuredClone(duplicateRepo.repositories[0]));
  assert.throws(() => summarize(duplicateRepo));

  const wrongCount = clone();
  wrongCount.repositories[0].count++;
  assert.throws(() => summarize(wrongCount));
});

test('rejects PR URLs that disagree with their repository and number', () => {
  const data = clone();
  data.merged[0].url = 'https://github.com/Twigpine/zero/pull/999999';
  assert.throws(() => summarize(data));
});

for (const invalidDate of ['not-a-date', '2026-04-31T12:00:00Z', '2026-02-29T12:00:00Z']) {
  test(`rejects malformed or impossible merge dates: ${invalidDate}`, () => {
    const data = clone();
    data.merged[0].mergedAt = invalidDate;
    assert.throws(() => summarize(data));
  });
}

test('rejects impossible snapshot dates and timestamps outside the canonical UTC dataset format', () => {
  for (const generatedAt of ['2026-11-31T12:00:00Z', 'November 17, 2026']) {
    assert.throws(() => summarize({ ...clone(), generatedAt }), generatedAt);
  }
  const data = clone();
  data.merged[0].mergedAt = '2026-04-01T00:30:00+02:00';
  assert.throws(() => summarize(data), 'offset timestamps must not silently group under their non-UTC date');
});

const expected = [
  ['Apr', 34],
  ['May', 6],
  ['Jun', 94],
  ['Jul', 34],
  ['Aug', 16],
  ['Sep', 16],
  ['Oct', 37],
  ['Nov', 8],
  ['Dec', 1],
];

test('the calendar, the text alternative and the linked tables describe the same merges', () => {
  const summary = summarize(snapshot);
  assert.deepEqual(
    summary.months.map(({ label, count }) => [label, count]),
    expected,
  );
  const notes = breakdown(summary);
  let running = 0;
  for (const [month, count] of expected) {
    running += count;
    assert.ok(notes.includes(`| ${month} 2026 | ${count} | ${running} |`));
    assert.ok(chartAlt(summary).includes(`${month} ${count}`));
  }
  for (const repo of summary.repositories) {
    const row = notes.split('\n').find((line) => line.startsWith('| [' + repoLabels[repo.name] + ']'));
    assert.ok(row?.includes(repo.url + '/pulls?'));
    assert.ok(row?.endsWith(`| ${repo.count} |`));
  }
  assert.ok(notes.includes('**6** merged in the preceding 30 days'));
});

function verifyWindows(svg, months) {
  const facades = [
    ...svg.matchAll(/<g data-month="(\w+)" data-merges="(\d+)">([\s\S]*?)<g class="windows">([\s\S]*?)<\/g>/g),
  ];
  assert.equal(facades.length, months.length);
  const shift = Number(svg.match(/shape-rendering="crispEdges" transform="translate\(0 (\d+)\)"/)[1]);
  const rooms = new Set();
  let total = 0;
  for (const [index, [label, count]] of months.entries()) {
    const [, name, value, , windows] = facades[index];
    assert.equal(name, label);
    assert.equal(Number(value), count);
    const positions = [...windows.matchAll(/<use href="#lamp[0-2]" x="(\d+)" y="(-?\d+)"\/>/g)];
    assert.equal(positions.length, count, label);
    for (const [, x, y] of positions) {
      assert.ok(+x > 0 && +x + 3 < 480 && +y + shift > 0 && +y + 4 <= 152, 'windows stay within the skyline');
      const position = x + ',' + y;
      assert.ok(!rooms.has(position), 'two merges cannot occupy the same window');
      rooms.add(position);
    }
    total += count;
  }
  assert.equal(rooms.size, total);
  assert.equal((svg.match(/<use href="#lamp/g) ?? []).length, total);
  assert.ok(svg.includes(`<title id="title">${total} public Twigpine pull requests merged</title>`));
}

for (const theme of ['dark', 'light']) {
  for (const mobile of [false, true]) {
    test(`${theme} ${mobile ? 'mobile' : 'desktop'} shows every merge and month even with motion disabled`, () => {
      const svg = renderSvg(summarize(snapshot), theme, mobile);
      assert.ok(svg.includes(mobile ? 'viewBox="0 0 480 256"' : 'viewBox="0 0 480 208"'));
      assert.ok(svg.includes('role="img" aria-labelledby="title description"'));
      assert.ok(svg.includes('through 15 Dec 2026'));
      const texts = [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]);
      assert.deepEqual(texts, [
        '246',
        'pull requests merged',
        'One lit window per PR',
        ...expected.flat().map(String),
      ]);
      verifyWindows(svg, expected);
      assert.ok(svg.includes('class="tail"'));
      assert.ok(svg.includes(theme === 'dark' ? 'class="meteor"' : 'class="birds"'));
      const style = svg.match(/<style>([\s\S]*?)<\/style>/)[1];
      assert.ok(style.includes('@media (prefers-reduced-motion:no-preference)'));
      assert.doesNotMatch(style.split('@media')[0], /animation:/);
      assert.doesNotMatch(style, /\.windows|#lamp|\.facade/);
      assert.ok(!/<script\b|<foreignObject\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(svg));
      assert.ok(Buffer.byteLength(svg) < 70_000, 'keep each image small');
    });
  }
}

function withTimes(times, generatedAt) {
  const repo = 'Twigpine/zero';
  const url = 'https://github.com/' + repo;
  return {
    ...snapshot,
    generatedAt,
    repositories: [{ name: repo, url, count: times.length }],
    merged: times.map((mergedAt, i) => ({ repo, number: i + 1, mergedAt, url: url + '/pull/' + (i + 1) })),
  };
}

test('empty months and a merge exactly at midnight on the snapshot date keep their own columns', () => {
  const midnight = '2026-03-01T00:00:00Z';
  const summary = summarize(withTimes(['2025-12-31T23:59:59Z', '2026-01-01T00:00:00Z', midnight], midnight));
  verifyWindows(renderSvg(summary, 'dark'), [
    ['Dec', 1],
    ['Jan', 1],
    ['Feb', 0],
    ['Mar', 1],
  ]);
});

test('a busy month grows the canvas without losing merges', () => {
  const date = '2026-09-04T20:30:00Z';
  const summary = summarize(withTimes(Array(216).fill(date), date));
  const svg = renderSvg(summary, 'light');
  verifyWindows(svg, [['Sep', 216]]);
  const height = Number(svg.match(/viewBox="0 0 480 (\d+)"/)[1]);
  assert.ok(height > 208);
});

test('the skyline and its alt text roll forward together while the full history stays in the table', () => {
  const summary = summarize({ ...snapshot, generatedAt: '2027-01-01T14:20:00Z' });
  verifyWindows(renderSvg(summary, 'dark'), [...expected.slice(1), ['Jan', 0]]);
  assert.match(chartAlt(summary), /My 212 merged Twigpine pull requests/);
  assert.ok(breakdown(summary).includes('| Jan 2027 | 0 | 246 |'));
  assert.ok(breakdown(summary).includes('| Apr 2026 | 34 | 34 |'));
});

test('unsupported themes fail instead of generating a broken asset', () => {
  for (const name of ['unknown', 'constructor', '__proto__'])
    assert.throws(() => renderSvg(summarize(snapshot), name));
});
