# Prescription tracker

A private tracker for prescriptions and supplements: when to refill, when to ask for a renewal, when to buy more, and when to replace a device. Reminders go into your own calendar as an .ics file.

## Where your data lives

Only in the browser you use it in, on that device. Nothing is sent to a server, and nothing is stored in this repository.

- The code in this repo is public (GitHub Pages sites are public). That's fine: it contains no personal information.
- **Never commit a backup file (`rx-backup-*.json`) or calendar file (`.ics`) here.** `.gitignore` blocks them, but uploads through the GitHub website ignore `.gitignore`, so take care when using "Upload files".
- Each browser keeps its own list. Use the same browser and the same address every time, and bookmark it.
- The app keeps a second copy inside the browser and asks the browser not to clear its storage. It still can't survive "Clear browsing data", so download a backup now and then; the app reminds you.

## Updating

Replace `index.html` with a new version. Your data isn't touched, because it isn't in the file. If you change any file, bump `CACHE` in `sw.js` (for example `rx-tracker-v3` to `rx-tracker-v4`) so installed copies pick up the change.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app |
| `sw.js` | Offline support |
| `manifest.webmanifest`, `icon.svg` | Lets you install it as an app on your computer or phone |
