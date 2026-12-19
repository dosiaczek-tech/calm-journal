# Calm Journal

A warm, beige & soft pastel open-source daily health and personal journal — designed with a single consistent visual system, **Dropbox OAuth sync**, **reminders with a gentle sound chime + phone `.ics` export**, **English (default) & Polish (`EN | PL`)** language switcher, and a **slide-out AI assistant** supporting **Gemini, Grok, Claude, and ChatGPT**.

No backend server or database required — runs 100% statically on **Cloudflare Pages** or **GitHub Pages**, keeping your entries in human-readable Markdown files inside your own Dropbox folder.

---

## Features

- **Cohesive Visual System**: Single design-token palette (oat beige, soft latte, cocoa brown, soft pastels) and soft rounded typography (`Nunito`) across every page and panel.
- **Identical Left Sidebar Navigation**: Calendar / Journal, Notes, and Settings — plus live Dropbox sync status.
- **Custom Journal Name & Dedicated Dropbox Folder**: Name your journal anything you like on first launch or in Settings.
- **Global `EN | PL` Switcher**: English by default, switchable globally from the top-right header.
- **Dropbox Sync (OAuth 2.0 PKCE)**: Sign in directly in the browser (no App Secret required). Stores readable Markdown files under:
  - `<YourFolder>/days/YYYY/MM/YYYY-MM-DD.md`
  - `<YourFolder>/notes/<note>.md`
  - `<YourFolder>/config.json`
- **Slide-out Right AI Panel**: View your selected day on the left while chatting with **Gemini**, **Grok**, **Claude**, or **ChatGPT** on the right. The assistant reads your recent journal context and automatically logs entries, summaries, notes, and reminders.
- **Reminders & Sound**: Built-in browser notifications + gentle Web Audio chime + one-click `.ics` export for native iPhone/Android calendar alerts.

---

## Quick Start (Local)

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Deploy to Cloudflare Pages (Recommended)

1. Push this repository to GitHub.
2. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Select the `calm-journal` repository:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. *(Optional)* Add environment variable `VITE_DROPBOX_APP_KEY` so Dropbox sign-in is pre-configured for visitors.
5. Click **Save and Deploy** — your app will be live at `https://calm-journal.pages.dev` (or your custom domain).

---

## Connect Dropbox (2-Minute Setup)

1. Go to [Dropbox App Console](https://www.dropbox.com/developers/apps) → **Create app**.
2. Choose **Scoped access** → **Full Dropbox** (or **App folder**).
3. Name your app (e.g. `Calm Journal`) and click **Create app**.
4. Open the **Permissions** tab and enable:
   - `files.metadata.read`
   - `files.content.read`
   - `files.content.write`
   - `account_info.read`
   Click **Submit**.
5. Open the **Settings** tab:
   - Copy your **App key**.
   - Under **OAuth 2 → Redirect URIs**, add your exact site URL shown in Calm Journal's **Settings** page (e.g. `https://calm-journal.pages.dev/` and `http://localhost:5173/`).
6. Paste the **App key** into Calm Journal → **Settings** (or set `VITE_DROPBOX_APP_KEY` in Cloudflare Pages) and click **Sign in with Dropbox**.

---

## License

MIT — see [LICENSE](./LICENSE).
