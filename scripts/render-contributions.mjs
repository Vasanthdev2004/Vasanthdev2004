import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chartMonths, renderSvg } from './merge-skyline.mjs';

export { renderSvg };

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const day = 86_400_000;
const labels = {
  'Twigpine/zero': 'Zero',
  'Twigpine/openclaude': 'OpenClaude',
  'Twigpine/node': 'Node',
  'Twigpine/openlaunch': 'Openlaunch',
  'Twigpine/node-explorer': 'Node Explorer',
  'Twigpine/openclaude-skills': 'OpenClaude Skills',
};

function parseUtc(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return NaN;
  const timestamp = Date.parse(value);
  const canonical = value.length === 20 ? value.slice(0, -1) + '.000Z' : value;
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === canonical ? timestamp : NaN;
}

export function summarize(data) {
  const end = parseUtc(data.generatedAt);
  if (!Number.isFinite(end) || data.author !== 'Vasanthdev2004' || data.org !== 'Twigpine') {
    throw new Error('Unexpected snapshot identity or timestamp.');
  }
  if (!Array.isArray(data.merged) || !data.merged.length || !Array.isArray(data.repositories)) {
    throw new Error('A complete, nonempty public snapshot is required.');
  }
  const counts = new Map();
  const seen = new Set();
  for (const pr of data.merged) {
    const date = parseUtc(pr.mergedAt);
    if (
      !Object.hasOwn(labels, pr.repo) ||
      !Number.isInteger(pr.number) ||
      pr.number < 1 ||
      pr.url !== `https://github.com/${pr.repo}/pull/${pr.number}` ||
      !Number.isFinite(date) ||
      date > end ||
      seen.has(pr.url)
    ) {
      throw new Error('Invalid, duplicate, future-dated, or non-allowlisted PR.');
    }
    seen.add(pr.url);
    counts.set(pr.repo, (counts.get(pr.repo) || 0) + 1);
  }
  const repoNames = new Set(data.repositories.map((repo) => repo.name));
  if (
    repoNames.size !== data.repositories.length ||
    repoNames.size !== counts.size ||
    data.repositories.some(
      (repo) => repo.count !== counts.get(repo.name) || repo.url !== `https://github.com/${repo.name}`,
    )
  ) {
    throw new Error('Repository counts do not reconcile with the PR records.');
  }
  const sorted = [...data.merged].sort((a, b) => Date.parse(a.mergedAt) - Date.parse(b.mergedAt));
  const first = new Date(sorted[0].mergedAt);
  const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1);
  const endDay = Date.UTC(
    new Date(end).getUTCFullYear(),
    new Date(end).getUTCMonth(),
    new Date(end).getUTCDate(),
  );
  const byDay = new Map();
  const byMonth = new Map();
  for (const pr of sorted) {
    const key = pr.mergedAt.slice(0, 10);
    const month = key.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) || 0) + 1);
    byDay.set(key, (byDay.get(key) || 0) + 1);
  }
  let cumulative = 0;
  const points = [{ time: start, value: 0 }];
  for (let time = start; time <= endDay; time += day) {
    cumulative += byDay.get(new Date(time).toISOString().slice(0, 10)) || 0;
    points.push({ time: Math.min(time + day, end), value: cumulative });
  }
  const months = [];
  for (let time = start; time <= endDay;) {
    const date = new Date(time);
    months.push({
      time,
      label: date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      year: date.getUTCFullYear(),
      count: byMonth.get(date.toISOString().slice(0, 7)) || 0,
    });
    time = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  }
  return {
    total: sorted.length,
    points,
    start,
    end,
    months,
    recent: sorted.filter((pr) => Date.parse(pr.mergedAt) >= end - 30 * day).length,
    repositories: [...data.repositories].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    snapshot: new Date(end).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

// Plain Markdown gives screen readers the same data as the graphic and
// keeps the snapshot useful for people who want the repository totals.
export function breakdown(summary) {
  const table = [
    '## By repository',
    '',
    `By ${summary.snapshot}, Twigpine had merged **${summary.total}** of my pull requests across ${summary.repositories.length} public repositories. Of those, **${summary.recent}** merged in the preceding 30 days.`,
    '',
    '| Repository | Merged PRs |',
    '| --- | ---: |',
    ...summary.repositories.map(
      (repo) =>
        `| [${labels[repo.name]}](${repo.url}/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | ${repo.count} |`,
    ),
    '',
    '## By month',
    '',
    'Each lit window in the skyline represents one merged pull request. The last month runs through the snapshot time. All dates use UTC.',
    '',
    '| Month | Merged PRs | Running total |',
    '| --- | ---: | ---: |',
  ];
  let running = 0;
  for (const month of summary.months) {
    running += month.count;
    table.push(`| ${month.label} ${month.year} | ${month.count} | ${running} |`);
  }
  return table.join('\n');
}

export function chartAlt(summary) {
  const months = chartMonths(summary);
  const total = months.reduce((sum, month) => sum + month.count, 0);
  return `My ${total} merged Twigpine pull requests by month through ${summary.snapshot}. Each lit window is one merge. ${months.map((m) => m.label + ' ' + m.count).join(', ')}.`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = JSON.parse(readFileSync(resolve(root, 'data/twigpine-contributions.json'), 'utf8'));
  const summary = summarize(data);
  const check = process.argv.includes('--check');
  const notes = resolve(root, 'data/README.md');
  const original = readFileSync(notes, 'utf8').replace(/\r\n/g, '\n');
  const area = /<!-- totals -->[\s\S]*?<!-- end totals -->/;
  if (!area.test(original)) throw new Error('Missing contribution table markers in data/README.md');
  const updated = original.replace(area, '<!-- totals -->\n\n' + breakdown(summary) + '\n\n<!-- end totals -->');
  if (check && updated !== original) throw new Error('Stale contribution tables in data/README.md');
  if (!check && updated !== original) writeFileSync(notes, updated);
  if (!check) mkdirSync(resolve(root, 'assets'), { recursive: true });
  for (const theme of ['dark', 'light']) {
    for (const mobile of [false, true]) {
      const file = resolve(root, `assets/contributions-${theme}${mobile ? '-mobile' : ''}.svg`);
      const svg = renderSvg(summary, theme, mobile);
      if (check) {
        if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== svg)
          throw new Error(`Stale generated asset: ${file}`);
      } else writeFileSync(file, svg);
    }
  }
  console.log(
    `${check ? 'Verified' : 'Rendered'} four skylines and the tables from ${summary.total} public merges; ${summary.recent} in the last 30 days.`,
  );
}
