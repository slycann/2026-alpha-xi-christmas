# Alpha Xi Christmas Party

The website for the Alpha Xi Christmas Party, hosted on GitHub Pages. Year 22 was
Saturday, December 26, 2026.

| Page | Address | What it is |
| --- | --- | --- |
| Front page | `/` | Thank-you page with the 2026 group photo and the memory wall (passcode) |
| Party date | `/next-party/` | How the date is picked, with a chart of the rules (no passcode) |
| 2026 invitation | `/2026-invite/` | The archived invitation (passcode). RSVPs are closed and visits aren't logged |

The passcode is shared with guests directly; it isn't written anywhere in this repo.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `js/main.js` | The front page. **Settings are at the top of `main.js`.** |
| `css/style.css` | Styles for the front page, also used by `next-party/` |
| `next-party/` | The party date page. The seven rules are the table rows in its `index.html` |
| `2026-invite/` | The archived invitation, with its own copy of its styles and script |
| `images/` | Party photos, resized for the web |
| `apps-script/Code.gs` | The Google Apps Script that reads and writes the party's Google Sheet |
| `.github/workflows/memory-alerts.yml` | Sends an ntfy notification when a memory is added |

After changing `css/style.css` or `js/main.js`, change the `?v=` on their links in `index.html`
(and the style link in `next-party/index.html`) so returning visitors get the new version right away.

## The album photos

The photos under the group picture are copies in `images/2026/`; the button opens the Google
Photos album. New photos in the album don't appear on the page by themselves. To swap one, replace
the file (landscape, or portrait for the ones marked `tall` in `index.html`) and update its `alt` text.

## The memory wall

The form and the wall sit above the group photo, so each new memory pushes the photo down.

Memories are saved in the Sheet's **Memories** tab, and the page shows them newest first. The
page receives the name, the memory, when it was posted, its ID, and who last edited it and when.
Everything else stays in the Sheet:

- the party year and a word count
- whether the name matches someone on the RSVPs tab, and the name that device RSVP'd with
- device type, browser, operating system, screen size, time zone, and language
- the site they came from, if any

**Anyone can edit a memory** with its Edit button. They have to give a name, which shows on the
memory as "edited by". Names aren't checked, so treat them as a courtesy. The **Edits** tab keeps
the text before and after every edit; to undo one, copy its **Before** text back into the
Memories tab. If two people edit the same memory at once, the second is shown the first one's version.

**To take a memory off the page,** untick its **Show on page** box. Tick it to bring it back.
**Host notes** is a free column for you. Fixing a typo in the Sheet fixes it on the page too.

Enter sends a memory; Shift+Enter starts a new line. The form allows 600 characters, ignores
repeat taps, and stops accepting posts and edits for a while after about 30 in 10 minutes.
If the script that's deployed is older than the memory wall, the page says "The wall opens soon"
and keeps the form closed. If it's older than editing, times and Edit buttons don't show.

**New memories send a notification** to your phone through [ntfy](https://ntfy.sh). A scheduled
GitHub job (`.github/workflows/memory-alerts.yml`) is set to check the wall every 5 minutes, but
GitHub skips most of those, so an alert can be hours late. The topic to subscribe to in the ntfy app is stored as the
repository secret `NTFY_TOPIC`, never in the code, because anyone who knows it can read the
notifications. To change it, run `gh secret set NTFY_TOPIC` or use **Settings → Secrets and
variables → Actions**; to stop the notifications, delete it. To send a test, open
**Actions → Memory alerts → Run workflow** and tick **Also send a test notification**. GitHub turns scheduled jobs off after 60 days without
any change to the repository; turn it back on from that same page.

The Google script doesn't send these itself because Google blocked it from getting permission to
reach outside services. The page can't send them either: ntfy refuses messages that come from this
site's address.

For a new party year, change `PARTY_YEAR` in `Code.gs` and redeploy. The wall starts fresh and
the old memories stay in the Sheet.

## Connect the site to the Google Sheet (one time, about 3 minutes)

This is already done for the live site. These steps are for reconnecting it or setting up a new Sheet.

Tip: do this in a private/incognito window signed in to **only** the Google account that owns
the Sheet. Apps Script authorization often fails when several Google accounts are signed in.

1. Open the Sheet, then **Extensions → Apps Script**.
2. Delete whatever is in `Code.gs` and paste in everything from `apps-script/Code.gs`
   (keep the `/** @OnlyCurrentDoc */` first line). Click **Save**.
3. Authorize it: click **Run** in the toolbar above the code (`setup` is the first function,
   so it's the one that runs), then **Review permissions** and pick your account. You can also
   skip this step: Deploy (step 4) shows the same permission prompt. It should only ask to
   "View and manage spreadsheets that this application has been installed in".
   If Google says the app is unverified, click **Advanced → Go to … (unsafe)**. It's your own script.
4. Click **Deploy → New deployment**. Click the gear next to "Select type" and pick **Web app**.
   - Description: `Party site`
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. In `js/main.js`, paste it between the quotes on the `SCRIPT_URL` line:
   ```js
   const SCRIPT_URL = 'https://script.google.com/macros/s/XXXXXXXX/exec';
   ```
7. Commit and push.

If you later edit the script, use **Deploy → Manage deployments → Edit → Version: New version**
so the URL stays the same.

## Site traffic

The front page sends three events to the same Apps Script: **Page view** (every time
the page opens), **Unlocked** (correct passcode entered) and **Wrong passcode**. Each lands as a
row in the Sheet's **Visits** tab with a timestamp, a random device ID and Phone/Computer.
The **Traffic** tab totals them: page views, devices that opened the page, devices that
unlocked it, wrong attempts, phone vs. computer, RSVPs, and a by-day table.

- Counts are per device, not per person: one brother on a phone and a laptop counts twice.
- The device ID is random. It's never sent with a memory, so it isn't connected to any name.
- Only the live site (`slycann.github.io`) is logged; local previews aren't.
- To leave your own devices out, open the site once on each with `?notrack` on the end:
  `https://slycann.github.io/2026-alpha-xi-christmas/?notrack`. Use `?track` to undo it.

## Change the passcode

The page stores a SHA-256 hash of the passcode, not the passcode itself. To change it:

```bash
printf 'NEWCODE' | shasum -a 256
```

Paste the result into `PASS_HASH` in `js/main.js` (and `2026-invite/main.js` for the archive).

## About the passcode (read this)

GitHub Pages has no real password protection, so the passcode screen is a courtesy lock that
keeps casual visitors and search engines out (the page also tells search engines not to index it).
Someone who views the page source, or browses the GitHub repository, can still see the
addresses, photos, and memory wall. Don't put anything on the site you wouldn't be OK with a stranger seeing.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
