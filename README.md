# Delivery flow

A four stage release pipeline for small web projects, built for teams where most of the code is
written by AI agents and one person is accountable for what reaches production.

It costs nothing to run: GitHub Actions, Gitleaks, npm audit, Playwright and Dependabot.
I extracted it from the pipeline that ships [danoanca.ro](https://danoanca.ro), a production site
with a CRM behind it.

## The rule

No code reaches production without passing, in order:

| Stage | What it checks | Blocks the release? |
| --- | --- | --- |
| 1. Dev | script syntax, `npm test`, `npm run build` | Yes |
| 2. Security | Gitleaks over the full history, `npm audit` at high and above, external domains against an approved list | Yes |
| 3. Preview | deploys the branch to its own preview address | No |
| 4. Tester | Playwright on desktop, Android and iPhone profiles against the preview | Yes, before merge |
| Release | merge to `main` only after the owner says yes. Production deploys only if stages 1 and 2 pass, then the tester runs against the live site. | |

Stages 2 and 4 each have a second half that automation cannot do: a review by an agent or person
who did not write the code. The owner sees all of it on one [approval card](docs/approval-card.md)
before merging.

## What is in here

- `.github/workflows/delivery.yml`: the pipeline. Actions are pinned to commit hashes, Gitleaks is
  verified by checksum, and the deploy job never runs for Dependabot or for tags.
- `scripts/check-external-domains.mjs`: fails the build when the code loads or calls a domain that
  is not in `security/approved-domains.json`. Adding a third party becomes a reviewed one line diff.
- `scripts/build.mjs`: publishes only files tracked by git, so nothing left on a laptop leaks out.
- `tests/e2e/site.spec.mjs`: read only browser tests. They block analytics, never submit a form,
  and fail if a page makes any non GET request.
- The sitemap parity test: every address in the live sitemap must also answer on the version under
  test. It exists because it caught a real case, described below.
- `docs/approval-card.md`: the card the owner reads before saying yes.

## Why the parity test exists

On the first run of this pipeline, a pull request was green on every automated check and would
still have removed a page from production. The page had been deployed from a laptop weeks earlier
and never committed. Tests written against the repository could not see it, because the repository
was not the source of truth yet. Comparing against the live sitemap could.

## Using it

1. Copy the repository, replace `site/` with your project and adjust `npm test` and `npm run build`.
2. Set `OWN_DOMAINS` in the security job, and list your third parties in `security/approved-domains.json`.
3. To enable preview and release on Cloudflare Pages, add the repository secrets
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and the variables `PAGES_PROJECT` and
   `LIVE_URL`. Without them the flow stops after stage 2 and deploys nothing.
4. Protect `main`: require the Dev and Security checks and a pull request.

Run the tester locally with `E2E_BASE_URL=https://your-site.example npx playwright test`.

## Things I learned the hard way

- Give preview deployments their own database. By default a preview can end up bound to production
  data, which puts unreviewed code in front of real records on a public address.
- Keep deploy secrets in an environment restricted to `main` once more than one person can push.
- A rate limiter that fails open needs a test on the live site after release. Otherwise a missing
  table disables it silently.
- Major dependency updates wait for a compatibility check, even when the pull request is green.

## License

MIT
