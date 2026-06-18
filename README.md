# Steam → F95Zone Search

A userscript that adds a one-click F95Zone search button to Steam Store, Steam Community Hub, and SteamDB game pages — so you can check whether a game has adult content or a modded version on F95Zone without leaving the page.

---

## Features

- Adds an F95Zone button to the nav bar on **Steam Store** and **Steam Community Hub** pages
- Adds an F95Zone button to the external links row on **SteamDB** app pages
- Clicking the button opens F95Zone search results directly, pre-filtered to the game's title
- Uses XenForo's search API with CSRF resolution to link directly to the results page, with a standard search URL as fallback
- Strips CS.RIN.RU bracket tags (e.g. `[Adult]`, `[Early Access]`) from Steam titles before searching to improve match accuracy
- Buttons are styled to blend natively into each site's existing UI

---

## Supported Sites

| Site | Button location | Button style |
|---|---|---|
| `store.steampowered.com/app/*` | Nav bar, left of Community Hub | Icon only |
| `steamcommunity.com/app/*` | Nav bar, left of Store Page | Icon only |
| `steamdb.info/app/*` | External links row, left of Store | Icon + "F95" label |

---

## Installation

**Requires a userscript manager.** [Violentmonkey](https://violentmonkey.github.io/) is recommended for Firefox. [Tampermonkey](https://www.tampermonkey.net/) also works.

**Install from GitHub (always latest):**

[![Install](https://img.shields.io/badge/Install-userscript-blue?style=for-the-badge)](https://raw.githubusercontent.com/vexxowo/Steam-F95Zone-Search/main/steam-f95zone-search.user.js)

Click the badge above. Your userscript manager will intercept the `.user.js` URL and prompt you to install.

---

## How It Works

### Button injection

The script polls for a known anchor element (e.g. "Community Hub" on the store page) every 500 ms, waiting for Steam's dynamic content to finish rendering. Once found, it inserts the F95Zone button immediately before it and inherits the host site's button classes so the styling matches without custom CSS.

### Search URL resolution

Rather than linking to a generic keyword search, the script resolves a direct results URL:

1. Fetches the F95Zone homepage to extract the XenForo CSRF token from the page source
2. POSTs a title-only search to F95Zone's search endpoint
3. Reads the redirect URL from the response (`/search/{id}/`) and sets that as the button's `href`

If either step fails, the button falls back to a standard `f95zone.to/search/?q=` URL so it always works.

### Favicon on SteamDB

SteamDB's Content Security Policy blocks external image sources, which prevents the F95Zone favicon from loading normally. The script works around this by fetching the favicon as an `ArrayBuffer` via `GM_xmlhttpRequest` (which runs outside the page's CSP context), converting it to a base64 data URI, and setting that as the image `src`.

---

## Permissions

| Permission | Reason |
|---|---|
| `GM_xmlhttpRequest` | CSRF token fetch, search POST, and favicon fetch on SteamDB |
| `@connect f95zone.to` | Allows the above requests to reach F95Zone |

---

## Compatibility

Works alongside other userscripts that inject buttons into the same areas, including the SteamDB extension and CS.RIN.RU userscript. The F95Zone button is inserted relative to existing native buttons, so injection order does not matter.

---

## License

[MIT](LICENSE)
