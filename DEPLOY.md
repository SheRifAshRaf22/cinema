This site is deployed to Cloudflare Pages, project `cinema`: https://cinema-cql.pages.dev/
A push to this repo does NOT publish the site. GitHub Pages is no longer the host.

Deploy from a clean copy of this repo (no .git) that leaves DEPLOY.md out — this file must never be served on the public site:
  rsync -a --exclude .git --exclude DEPLOY.md ./ /tmp/site/
  cd /tmp/site
  CLOUDFLARE_ACCOUNT_ID=5901a058d166804498671d010238b7fc CLOUDFLARE_API_TOKEN=<token> npx wrangler pages deploy . --project-name=cinema --branch=main

`_headers` (CSP, HSTS, XFO) lives in this repo and must stay: Pages applies it on every deploy.
The token is in the vault as "Cloudflare API token (Pages deploy, shefo11111)" (Cloudflare Pages: Edit).
The old sherifashraf22.github.io/cinema/ address forwards visitors here; keep that redirect in index.html.
