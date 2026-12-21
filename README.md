# reimel.xyz — Reimel Ltd company website

Static company site for **Reimel Ltd**, hosted on GitHub Pages under the custom domain **reimel.xyz**.
Purpose: pass **Google Play Console organization verification** and host the app privacy policies, replacing
the old Google Sites page. No frameworks, no build step, no external requests — plain HTML/CSS.

## Contents

```
index.html                 Homepage: hero, "why our apps are different" strip, live-app grid
apps/index.html            All apps: live cards (icon + screenshot + Play badge) + coming cards + policy links
apps/tasbih-plus.html      Landing page, Tasbih+ (SEO: tasbih counter, prayer times, offline Quran)
apps/subs-plus.html        Landing page, Subs+ (SEO: subscription tracker, cancel reminder)
apps/muslim-budget.html    Landing page, Muslim Budget (SEO: zakat calculator, halal budgeting)
apps/renewly.html          Landing page, Renewly (SEO: expiry / renewal reminders)
apps/birthday-plus.html    Landing page, Birthday+ (SEO: birthday reminder app)
contact.html               Contact + the ONLY page carrying the registered-office address
privacy/*.html             12 app privacy policies. URL PATHS ARE FROZEN (Play Console links to them)
img/                       Hero screenshots (420px WebP q82), app icons (192px WebP), google-play-badge.png
style.css                  Shared styles (single file, dark mode via prefers-color-scheme)
favicon.svg                Favicon
sitemap1.xml, robots.txt   SEO plumbing. 🚨 The name is sitemap1.xml, not sitemap.xml:
                           Search Console got permanently stuck on the old URL (never read it
                           once, 28-08 to 30-08) and only accepted a fresh one. Do not "tidy" the
                           name back without re-submitting, and keep ONE sitemap, never two.
                           Lists only pages some other page links to. Left out on purpose
                           (28-11-26): privacy/appkeeper, dictionary, tasbih (legacy apps) and
                           umrah (not on Play yet). They stay online for the in-app links.
                           🚨 A NEW app page also needs "Request indexing" in Search Console the
                           day it ships: on this site the sitemap alone has not got pages crawled.
CNAME                      contains: reimel.xyz
vault/dropbox/,            Vault+ Dropbox RETURN pages (21-12-26), QUIET: noindex, unlinked, not in the
vault/dropbox-test/        sitemap. Dropbox sends the browser here after "Allow" (?code=&state=); the
                           Vault+ app claims these exact paths, so the phone opens the app instead.
                           One file in both folders (the path picks the app). 🚨 Each address is
                           registered character for character in a Dropbox app (VaultPlus Family /
                           VaultPlus Test) and in the app's build: never rename or move them.
.well-known/assetlinks.json  Proof for Android that the Vault+ apps (com.albo.vault, release key
                           7F:A1:6E...; com.albo.vault.debug, this PC's debug key 0F:34:E1...) may
                           open reimel.xyz links. 🚨 Served only because of .nojekyll: GitHub Pages'
                           Jekyll drops folders whose name starts with a dot. Keep both files.
.nojekyll                  Turns Jekyll off (the site is plain HTML, so nothing else changes).
```

Footer on every page (one line): `© 2026 Reimel Ltd · Registered in England and Wales · Company No. 14523345 · Legal & contact` (links to contact.html). The registered-office street address appears ONLY on `contact.html`; keep it that way (UK trading-disclosure details stay readily accessible there).

---

## ✅ Pre-publish checklist (do these BEFORE pointing Play Console at the site)

1. **Companies House details — confirm they match your certificate.** These were taken from the public
   register (find-and-update.company-information.service.gov.uk/company/14523345, "REIMEL LTD", Active) and
   are used verbatim in the footer + home page:
   - Name: **Reimel Ltd** · Company No. **14523345** · **Registered in England and Wales**
   - Registered office: **159a High Street, Hornchurch, England, RM11 3YD**
   A mismatch here is the classic verification failure — eyeball it against the incorporation certificate once.
2. **⚠️ Eng-Alb Dictionary manifest still declares `CAMERA`.** `EngAlbDict/app/src/main/AndroidManifest.xml`
   still has `<uses-permission android:name="android.permission.CAMERA"/>` + a `uses-feature`, even though it
   was meant to be removed in v1.6 and the app has no camera code. The dictionary policy says "no special
   permissions." **Remove those two lines and rebuild/re-upload the APK** so the app's declared permissions
   match the policy (and the Play Data Safety form). Not blocking for the two apps being verified now
   (Trading Calculators, Tasbih+), but fix before relying on the dictionary policy.
3. **Contact address = `support@reimel.xyz` everywhere** (site, all policies, Play Console). The hand-off
   mentioned `contact@reimel.xyz` once for the contact page, but its own email-routing note says keep
   `support@reimel.xyz` as the single address (it already exists and is on the live policies). I used
   `support@` throughout. If you actually want a separate `contact@`, set up its routing first, then change
   `contact.html` + the footers.
4. **No placeholder pages** — every page is real content. Don't publish until 1–3 are settled.

---

## 1. GitHub Pages

1. Create a new repo (e.g. `reimel/reimel.xyz`, or under your account) and push these files to the default branch.
2. Repo → **Settings → Pages** → *Build and deployment* → **Deploy from a branch** → branch `main` / folder `/ (root)`.
3. Under **Custom domain**, enter `reimel.xyz` (the `CNAME` file already contains it, so this should auto-fill).
4. After DNS propagates (below), tick **Enforce HTTPS** (Play requires `https://`).

## 2. DNS (at your domain registrar)

- **Apex `A` records** for `reimel.xyz` → GitHub Pages IPs (add all four):
  - `185.199.108.153`
  - `185.199.109.153`
  - `185.199.110.153`
  - `185.199.111.153`
- **`CNAME` `www`** → `<github-username>.github.io.` (replace with your GitHub username/org).
- ⚠️ **Preserve existing email records.** When editing DNS, do **not** remove or overwrite any existing
  `MX` / forwarding / TXT records that make `support@reimel.xyz` work. Add the A/CNAME records alongside
  them. If mail stops after the change, a mail record was clobbered — restore it. (Only the A/CNAME/TXT
  below are new; MX stays as-is.)

## 3. Google Search Console (proof of ownership — what Play leans on)

1. Search Console → add a **Domain** property: `reimel.xyz`.
2. Copy the **TXT** verification record it gives you → add it at the registrar (alongside, not replacing,
   existing records) → **Verify**.

## 4. Google Play Console

1. Set the developer **website** to `https://reimel.xyz` and the **contact email** to `support@reimel.xyz`.
2. Per-app **privacy policy URLs**:
   - Trading Calculators → `https://reimel.xyz/privacy/trading-calculators.html`
     (also `terms/trading-calculators.html`. Drafted here as "PropDeck" until 10-09-26; that page
     was deleted rather than left as a redirect, since the app never published under that name)
   - Tasbih+ → `https://reimel.xyz/privacy/tasbih-plus.html`
   - (others under `https://reimel.xyz/privacy/…`)
3. Re-submit **organization verification**.
4. Ensure each app's **Data Safety** form matches its policy AND its manifest (Tasbih+: location used but
   *not collected/shared*; Trading Calculators: purchases via Google Play, and the artifact declares
   INTERNET + ACCESS_NETWORK_STATE because Play Billing merges them in).

**The old Google Sites page is gone.** `sites.google.com/view/reimel` (and its `/privacy-policy`,
`/officecalc-privacy`, `/app-keeper-privacy`, `/dictionary-privacy` sub-pages) was deleted on
11-08-26, once Play verification had long since succeeded and every live listing pointed here
instead. Verified at the time: the only source still referencing it was the retired `TasbihApp`,
and of the legacy packages only `com.albo.tasbih` (Tasbih+) is published, with its in-app link
already on `reimel.xyz`. 🚨 Every app policy now lives ONLY in this repo under `privacy/`, so those
URLs are the single point of failure for the Play listings: never rename or move one.
