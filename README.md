<div align="center">

<img src="docs/screenshots/hero.png" alt="Snoozly – self-hosted baby sleep tracker" width="100%">

**A self-hosted baby sleep tracker for one or more caregivers.**<br>
It runs on your own server, and the data stays there.

[![License: MIT](https://img.shields.io/badge/license-MIT-ffb86b?style=flat-square)](LICENSE)
![Node 24+](https://img.shields.io/badge/node-24%2B-8a7cf8?style=flat-square&logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/docker-ready-7cc4ff?style=flat-square&logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-8a7cf8?style=flat-square)
![Dependencies](https://img.shields.io/badge/dependencies-0-7cc4ff?style=flat-square)
![Languages](https://img.shields.io/badge/i18n-DE%20%7C%20EN-ffb86b?style=flat-square)

[Features](#-features) · [Screenshots](#-screenshots) · [Run](#-run) · [Install on your phone](#-install-on-your-phone) · [Home Assistant](#-home-assistant)

</div>

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/today-light.png" alt="Today view with the 24 h clock ring and the next predicted nap"><br><b>Today</b><br><sub>24 h ring, next nap, one-tap start</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/night-dark.png" alt="Night sleep running with the expected wake-up time"><br><b>Night mode</b><br><sub>Running sleep with expected wake-up</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/editor-light.png" alt="Bottom sheet editor for a nap"><br><b>Editor</b><br><sub>±1/5/15 min steps, notes, nap/night</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/log-dark.png" alt="Log of one day with naps, night sleep and a note"><br><b>Log</b><br><sub>Day by day, tap any entry to edit</sub></td>
    <td align="center"><img src="docs/screenshots/stats-light.png" alt="Stats for the last 14 days with night and nap bars"><br><b>Stats</b><br><sub>7, 14 or 30 days, night vs. naps</sub></td>
    <td align="center"><img src="docs/screenshots/sounds-dark.png" alt="Sleep sounds with white, pink and brown noise"><br><b>Sounds</b><br><sub>White, pink &amp; brown noise with timer</sub></td>
  </tr>
</table>

<sub>Dark is the default for night use; light follows the system setting.</sub>

## ✨ Features

### 😴 Logging
- Tracks only night sleep and naps. Start one with the **Nap** or **Night sleep** button; the likelier one is highlighted.
- Tap the running sleep, last night or any logged nap (or any entry in the log) to open an editor sheet: change start and end with ±1/±5/±15 min steps or the time picker, switch nap/night, add a note, or delete. Overlaps and future times are blocked.
- **Forgot to log?** If a predicted nap, bedtime or wake-up is more than an hour overdue and nobody logged it, it is filled in from the prediction and marked **auto** until someone confirms or edits it in the editor sheet. This only happens while something was logged by hand in the last 2 days.

### 🔮 Predictions
- Predicted naps and bedtime. They start from age-based wake windows.
- After 3 or more full logged days (night → naps → night) they adapt to your baby's recent days: the newest days count most, and a short or long nap shifts the next wake window by an amount learned from your logs.

### 📊 Overview
- A 24 h clock ring with logged and predicted sleep, plus a timeline for each day where you can edit or delete entries.
- Stats for 7, 14 or 30 days (night and nap sleep).

### 🎧 Extras
- White, pink and brown noise with a sleep timer.
- Browser reminders 10 minutes before a nap (needs HTTPS or localhost).
- German and English, chosen from the browser language and switchable in the header. To add a language, copy the `en` block in `public/i18n.js`.

### 👨‍👩‍👧 Family
- Supports several babies.
- Several caregivers can use it at once by opening the same URL; it refreshes every 20 s.

## 🚀 Run

```bash
docker compose up -d --build
```

| Setting | Where | Notes |
| --- | --- | --- |
| Time zone | `TZ` in `docker-compose.yml` | For example `America/New_York`. The predictions use local time. |
| URL | `http://<server>:8080` | |
| Data | `snoozly-data` volume | Stored in `/data/snoozly.db`. |
| Shared login | `BASIC_AUTH` in `docker-compose.yml` | Optional, one login for all caregivers. |
| Backup | `/api/export` | Downloads all data as JSON. |

Without Docker (Node 24+, no dependencies): `npm start`. Run the self-check with `npm test`.

To tune the wake windows, edit `AGE_TABLE` in `public/predict.js`.

## 📱 Install on your phone

The web app is a PWA (Progressive Web App), so you can add it to your home screen and it opens like a normal app:

- **Android (Chrome):** menu → *Install app*.
- **iPhone (Safari):** share button → *Add to Home Screen*.

> [!NOTE]
> Installing needs HTTPS, except on `localhost`. Put the container behind a reverse proxy with a certificate, for example Caddy, Nginx Proxy Manager, Traefik or a Tailscale/Cloudflare tunnel. HTTPS also enables the browser reminders. The data stays on your server; the app on the phone only shows it.

## 🏠 Home Assistant

`/api/status?baby=1` returns the current state (`awake`, `nap` or `night`) and the next predicted nap or bedtime:

```json
{
  "baby": "Mila",
  "state": "awake",
  "since": "2026-12-11T13:09:00.000Z",
  "next_type": "nap",
  "next_at": "2026-12-11T15:46:00.000Z",
  "expected_wake": null
}
```

Use it as a REST sensor in Home Assistant and send push notifications through the Companion app. A ready-made config is in [examples/homeassistant.yaml](examples/homeassistant.yaml).

## ⚠️ Disclaimer

The predictions come from general age-based wake windows and your own logs. They are not medical advice. Ask your pediatrician if you are worried about your baby's sleep.

## 📄 License

MIT, see [LICENSE](LICENSE). Icons are from [Phosphor Icons](https://phosphoricons.com) (MIT).

<sub>Screenshots show demo data.</sub>
