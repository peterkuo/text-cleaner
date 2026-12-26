# Text Cleaner

A fast, zero-upload offline text cleaner for iPhone, iPad, Android phones and tablets, and desktop browsers. Paste messy text from PDFs, chat apps, lists or web pages to repair broken line wraps, strip timestamps and hidden characters, normalize full/half-width scripts, deduplicate and sort rows, and remove URL tracking parameters (`utm_*`, `fbclid`, `gclid`, `igsh`, `si`, etc.).

> **Status:** `v001 · Beta` — core cleaning workflows verified locally. Full English and Traditional Chinese UI ships in Beta, with English fallback for the remaining 16 locales. All 18 localized directory names are configured in `tools/directory-names.json`.

## Features

- **4 one-click presets:** PDF Lines, Chat Copy, List Dedupe, Clean URLs.
- **Composable cleaning pipeline:** toggle hidden/control char removal, edge trimming, repeated space collapse, blank line handling, PDF wrap repair, chat timestamp/Read stripping, bullet/number prefix removal, URL tracker stripping, case-insensitive deduplication, CJK/ASCII width normalization, and sorting.
- **Instant stats & diff view:** monospace tabular character/line deltas, tracker/duplicate/hidden counts, and safe line-by-line diff preview.
- **Undo protection & privacy:** pasted text stays strictly in browser memory (never uploaded, never written to `localStorage` or URLs). Clearing input offers a 4.5s Undo toast.
- **100% local & offline:** zero external runtime dependencies, standalone offline HTML export (`Ctrl+S` / `⌘S`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/text-cleaner/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you have text in progress, reopen after copying or clearing. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S` or **? → Download offline HTML**. The saved HTML stays fixed on that version even online.

For iPhone and iPad, use Safari’s Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome’s menu and choose **Install** or **Add to Home screen**. Launch once online to cache the app.

Automatic language detection uses the browser’s primary language (English if unsupported). You can switch languages and share the tool link from **?**. Only your language choice and cleaning rule preferences are stored locally.

## Version history

Open Help (`?`) and expand **Version history** while online to open or download older published versions separately.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Public catalog: [TaiOne Web Apps](https://peterkuo.github.io/webApps/) (pending initial GitHub publication).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
