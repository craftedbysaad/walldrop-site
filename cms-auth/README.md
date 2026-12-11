# walldrop4k-cms-auth

A tiny Cloudflare Worker that lets Decap CMS's "Login with GitHub" button
work, since Cloudflare Pages doesn't include the OAuth handling Netlify
used to provide for free.

Two routes:

- **`GET /auth`** — only accepts requests coming from `SITE_URL` (the
  admin page), then sends the browser to GitHub to approve access.
- **`GET /callback`** — GitHub redirects here with a `code`; this trades
  it for a real access token, confirms the logged-in GitHub account can
  actually push to `GITHUB_REPO`, and hands the token back to the Decap
  admin page via the `postMessage` handshake Decap expects.

This Worker is already deployed in Cloudflare as `walldrop4k-cms-auth`, and
`src/admin/config.yml` already points at it (`base_url`). The main project's
`README.md` (section 4) explains how login fits into the site.

To redeploy it yourself: install Wrangler, run `npx wrangler login`, set the
two secrets below with `wrangler secret put`, then run `npx wrangler deploy`
from this folder. The login needs a GitHub OAuth App whose callback URL is
this Worker's `/callback` address. If the GitHub account or repo name changes,
update `GITHUB_REPO` in `wrangler.toml` and on the Worker in Cloudflare.

Config:

| Name                   | Kind              | Where it's set                         |
| ---------------------- | ----------------- | --------------------------------------- |
| `GITHUB_CLIENT_ID`     | secret            | `wrangler secret put GITHUB_CLIENT_ID`     |
| `GITHUB_CLIENT_SECRET` | secret            | `wrangler secret put GITHUB_CLIENT_SECRET` |
| `SITE_URL`             | plain var         | `wrangler.toml` → `[vars]` (`https://walldrop4k.site`) |
| `GITHUB_REPO`          | plain var         | `wrangler.toml` → `[vars]` (`craftedbysaad/walldrop-site`) |
