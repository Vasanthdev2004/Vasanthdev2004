# Public pull requests at Twigpine

<!-- totals -->

## By repository

By 15 Dec 2026, Twigpine had merged **246** of my pull requests across 6 public repositories. Of those, **6** merged in the preceding 30 days.

| Repository | Merged PRs |
| --- | ---: |
| [Zero](https://github.com/Twigpine/zero/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 180 |
| [OpenClaude](https://github.com/Twigpine/openclaude/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 38 |
| [Openlaunch](https://github.com/Twigpine/openlaunch/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 20 |
| [Node](https://github.com/Twigpine/node/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 5 |
| [Node Explorer](https://github.com/Twigpine/node-explorer/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 2 |
| [OpenClaude Skills](https://github.com/Twigpine/openclaude-skills/pulls?q=is%3Apr+is%3Amerged+author%3AVasanthdev2004) | 1 |

## By month

Each lit window in the skyline represents one merged pull request. The last month runs through the snapshot time. All dates use UTC.

| Month | Merged PRs | Running total |
| --- | ---: | ---: |
| Apr 2026 | 34 | 34 |
| May 2026 | 6 | 40 |
| Jun 2026 | 94 | 134 |
| Jul 2026 | 34 | 168 |
| Aug 2026 | 16 | 184 |
| Sep 2026 | 16 | 200 |
| Oct 2026 | 37 | 237 |
| Nov 2026 | 8 | 245 |
| Dec 2026 | 1 | 246 |

<!-- end totals -->

## About the data

The chart counts merged pull requests that Vasanth wrote across Twigpine’s public repositories. The separate review count covers distinct public pull requests by other authors that Vasanth reviewed. Both figures use the snapshot in [twigpine-contributions.json](./twigpine-contributions.json).

Each merge record includes a public pull request URL and the time GitHub recorded for the merge. The organization used to be called Gitlawb. GitHub redirects its old pull request URLs to the Twigpine ones recorded here.

The skyline shows up to nine calendar months. Each building covers one month, including months with no merges. Only the lit windows count. The building shapes, unlit rooms and distant skyline are decorative. The 30-day count ends at the same snapshot time.

The [coastal train](../assets/coastal-train.svg) uses a single SVG with light and dark palettes. The lettering uses outlines from [Space Grotesk](https://github.com/floriankarsten/space-grotesk), the same typeface as the portfolio. The train and skyline both respect reduced motion. Every window stays visible in the still image. All images live in this repository.

## Verify or regenerate

Use Node.js 22 or newer. The scripts run without installing packages or setting up credentials.

```sh
node --test
node scripts/render-contributions.mjs --check
```

## Refresh the snapshot

1. Search GitHub for `org:Twigpine author:Vasanthdev2004 is:pr is:merged is:public`. Fetch every page, reject incomplete results and verify that every repository is public.
2. Record each merge using `pull_request.merged_at` from search or `mergedAt` from GraphQL. The close time can differ from the merge time. Review any new repositories before adding them to the six public repositories the renderer accepts.
3. Record the total from `org:Twigpine reviewed-by:Vasanthdev2004 is:pr is:public -author:Vasanthdev2004` in `reviews.count`. Update the UTC snapshot timestamp and per-repository counts.
4. Update the profile summary, date, image description and chart tests. Run `node scripts/render-contributions.mjs` to rebuild the four skyline images and the tables above, then run both verification commands above.

The figures stay fixed until the next manual refresh.
