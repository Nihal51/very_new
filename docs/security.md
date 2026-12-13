# Security

What protects the site, and what still needs a click from you.

## In the code (works today)

- **Database rules** (`firestore.rules`, tested on every push): admins are
  Google accounts with a verified email listed in `admins/`; customers read
  only their own bookings, drivers only their own jobs; everything else is
  refused.
- **Page settings** (`app/layout.tsx`): GitHub Pages sends no security
  headers, so every page sets what a page can itself:
  - a Content Security Policy: scripts, frames and data connections only from
    this site and the Google services it uses (Firebase, reCAPTCHA, the alerts
    robot). A new outside service must be added to `CSP` there, or the browser
    blocks it — the browser console says which;
  - a frame guard: inside another site's frame a page stays invisible, so
    nobody can lay a fake page over the admin's buttons;
  - a referrer policy: links to other sites carry only the domain.
- **Secrets stay out of GitHub**: WhatsApp, Razorpay, RailRadar and the
  service-account key live in the robot's Script Properties; driver costs in
  the `DRIVER_COSTS` build secret. The Firebase web key in `.env.production` is
  public by design — limit it (below).

## Your clicks (do these)

1. **2-Step Verification on every admin Google account** (myaccount.google.com
   → Security). An admin account opens everything; keep the `admins/` list short.
2. **Limit the Firebase web key**: Google Cloud console → APIs & Services →
   Credentials → the "Browser key" → Application restrictions: *Websites* →
   `thedrivebuddy.in/*`, `*.thedrivebuddy.in/*`, `nihal51.github.io/*`,
   `drive-buddy-acc4c.firebaseapp.com/*` → Save. The phone apps use their own
   Android key; leave that one as it is.
3. **App Check** (blocks bookings sent by scripts): follow
   `docs/spam-protection.md`, part 3, in its order — the apps must send App
   Check tokens before you press *Enforce*, or real bookings are refused.

## Optional: Cloudflare in front (free)

GitHub Pages cannot send real security headers. Putting the domain on
Cloudflare's free plan adds them (HSTS with subdomains, frame-ancestors,
nosniff), plus bot and DDoS protection. Move the domain's DNS to Cloudflare,
keep the GitHub Pages records, proxy them (orange cloud), and add the headers
with a Transform Rule.
