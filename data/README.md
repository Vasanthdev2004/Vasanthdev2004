# Contribution chart data

The chart counts merged pull requests that Vasanth wrote across Twigpine’s public repositories. The separate review count covers distinct public pull requests by other authors that Vasanth reviewed. Both figures use the snapshot in [twigpine-contributions.json](./twigpine-contributions.json).

Each merge record includes a public pull request URL and the time GitHub recorded for the merge. The organization used to be called Gitlawb. GitHub redirects its old pull request URLs to the Twigpine ones recorded here.

The line adds up merges by UTC day and ends at the snapshot time. The 30-day window ends at the same time. The bars share a linear scale starting at zero.

The [coastal train](../assets/coastal-train.svg) uses a single SVG with light and dark palettes. The lettering uses outlines from [Space Grotesk](https://github.com/floriankarsten/space-grotesk), the same typeface as the portfolio. Both the train and the chart respect reduced motion. The moving highlight on the chart is decorative. All images live in this repository.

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
4. Update the profile summary, date, image description and chart tests. Run `node scripts/render-contributions.mjs` to rebuild the four chart images, then run both verification commands above.

The figures stay fixed until the next manual refresh.
