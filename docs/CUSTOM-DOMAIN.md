# Custom domain: learn.leadthewaylogistics.info

Goal: the kid app at https://learn.leadthewaylogistics.info/ and the parent site at https://learn.leadthewaylogistics.info/parents/.
Until this is done, both stay at https://joebonilla53.github.io/learning-garage/.

## Do these in order

1. **Add the DNS record** at the registrar or DNS host for `leadthewaylogistics.info`:

   | Type  | Name / Host | Value / Points to        | TTL               |
   |-------|-------------|--------------------------|-------------------|
   | CNAME | `learn`     | `joebonilla53.github.io` | Automatic or 3600 |

   Enter just `learn` as the name (most registrars add the domain themselves). No `https://`, no `/learning-garage` on the value. Some registrars want a trailing dot (`joebonilla53.github.io.`); both mean the same thing.

2. **Optional but recommended: verify the domain** so nobody else's GitHub Pages can claim it. On GitHub: profile picture → Settings → Pages → Add a domain → `leadthewaylogistics.info`. GitHub shows a TXT record (name like `_github-pages-challenge-joebonilla53`, plus a code). Add that TXT record at the registrar too, then press Verify.

3. **Wait until the record is live.** Usually 5 to 30 minutes, sometimes a few hours. Check at https://dnschecker.org/#CNAME/learn.leadthewaylogistics.info — it's live when it shows `joebonilla53.github.io`.

4. **Turn on the domain in GitHub** (only after step 3). Either merge this pull request (it adds the `CNAME` file), or type `learn.leadthewaylogistics.info` in repo Settings → Pages → Custom domain and press Save. Doing both is fine; they set the same thing.

5. **Turn on HTTPS.** In Settings → Pages, wait for the DNS check to go green and the certificate to be issued (can take up to an hour), then tick **Enforce HTTPS**.

6. **Before telling family devices about the new address**, sync tablet progress to a parent account: the browser keeps progress per web address, so the new address starts empty on a device that wasn't synced.

## Why the order matters

As soon as GitHub has the custom domain, it redirects joebonilla53.github.io/learning-garage/ to learn.leadthewaylogistics.info. If DNS isn't live yet, that redirect lands on a dead address and the app stops opening for everyone.

## Notes

- The app uses relative paths (`./index.html`, `parents/`), so moving from `/learning-garage/` to the root of the subdomain needs no code changes.
- The Android app's "Open parent site" link still points at the github.io address; GitHub's redirect sends it to the new domain, so it keeps working.
- Undo: delete the `CNAME` file (or clear the field in Settings → Pages) and the site goes back to the github.io address.
