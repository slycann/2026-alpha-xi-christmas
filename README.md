# Alpha Xi Christmas Party · Year 22

The invitation site for the 22nd Alpha Xi Christmas Party (Saturday, Dec 26, 2026 · 5 PM).
It's a static site hosted on GitHub Pages: a passcode screen, the party details, a
"Gold Elephant" gift exchange section, photo reels at the top and bottom, and a one-field
RSVP that writes to a Google Sheet.

The passcode is shared with guests directly; it isn't written anywhere in this repo.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: passcode screen, hero, The Night, gift exchange, RSVP |
| `css/style.css` | All styling (black & old gold, Christmas red/green accents) |
| `js/main.js` | Passcode check, photo reels, countdown, snow, RSVP submit. **Settings are at the top.** |
| `images/` | The six party photos, resized for the web |
| `apps-script/Code.gs` | The Google Apps Script that receives RSVPs and adds rows to the Sheet |

## Connect the RSVP form to the Google Sheet (one time, about 3 minutes)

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
   - Description: `RSVP`
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
6. In `js/main.js`, paste it between the quotes on the `RSVP_ENDPOINT` line:
   ```js
   const RSVP_ENDPOINT = 'https://script.google.com/macros/s/XXXXXXXX/exec';
   ```
7. Commit and push. Each RSVP shows up as a new row: timestamp + name.

If you later edit the script, use **Deploy → Manage deployments → Edit → Version: New version**
so the URL stays the same.

## Site traffic

The live site sends three events to the same Apps Script as RSVPs: **Page view** (every time
the page opens), **Unlocked** (correct passcode entered) and **Wrong passcode**. Each lands as a
row in the Sheet's **Visits** tab with a timestamp, a random device ID and Phone/Computer.
The **Traffic** tab totals them: page views, devices that opened the page, devices that
unlocked it, wrong attempts, phone vs. computer, RSVPs, and a by-day table.

- Counts are per device, not per person: one brother on a phone and a laptop counts twice.
- The device ID is random and isn't connected to names or RSVPs.
- Only the live site (`slycann.github.io`) is logged; local previews aren't.
- To leave your own devices out, open the site once on each with `?notrack` on the end:
  `https://slycann.github.io/2026-alpha-xi-christmas/?notrack`. Use `?track` to undo it.

## Change the passcode

The page stores a SHA-256 hash of the passcode, not the passcode itself. To change it:

```bash
printf 'NEWCODE' | shasum -a 256
```

Paste the result into `PASS_HASH` in `js/main.js`.

## About the passcode (read this)

GitHub Pages has no real password protection, so the passcode screen is a courtesy lock that
keeps casual visitors and search engines out (the page also tells search engines not to index it).
Someone who views the page source, or browses the GitHub repository, can still see the
addresses and photos. Don't put anything on the site you wouldn't be OK with a stranger seeing.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
