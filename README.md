# Snoozly – self-hosted baby sleep tracker

A self-hosted baby sleep tracker for one or more caregivers. It runs on your own server, and the data stays there.

<p align="center">
  <img src="docs/screenshots/today.jpg" width="200" alt="Today: sleep clock, next predicted nap and today's sleeps">
  <img src="docs/screenshots/edit.jpg" width="200" alt="Editor sheet for changing start and end of a sleep">
  <img src="docs/screenshots/log.jpg" width="200" alt="Log of one day's sleeps">
  <img src="docs/screenshots/stats.jpg" width="200" alt="Stats: night and nap sleep per day">
</p>

- Tracks only night sleep and naps. Start one with the **Nap** or **Night sleep** button; the likelier one is highlighted. Tap the running sleep, last night or any logged nap (or any entry in the log) to open an editor sheet: change start and end with ±1/±5/±15 min steps or the time picker, switch nap/night, add a note, or delete. Overlaps and future times are blocked.
- Forgot to log? If a predicted nap, bedtime or wake-up is more than an hour overdue and nobody logged it, it is filled in from the prediction and marked **auto** until someone confirms or edits it in the editor sheet. This only happens while something was logged by hand in the last 2 days.
- Predicted naps and bedtime. They start from age-based wake windows. After 3 or more full logged days (night → naps → night) they adapt to your baby's recent days: the newest days count most, and a short or long nap shifts the next wake window by an amount learned from your logs.
- A 24 h clock ring with logged and predicted sleep, plus a timeline for each day where you can edit or delete entries.
- Stats for 7, 14 or 30 days (night and nap sleep).
- White, pink and brown noise with a sleep timer. Browser reminders 10 minutes before a nap (needs HTTPS or localhost).
- German and English, chosen from the browser language and switchable in the header. To add a language, copy the `en` block in `public/i18n.js`.
- Supports several babies. Several caregivers can use it at once by opening the same URL; it refreshes every 20 s.

## Run

```bash
docker compose up -d --build
```

Set `TZ` in `docker-compose.yml` to your time zone (for example `America/New_York`), because the predictions use local time. Then open http://<server>:8080. Data is stored in the `snoozly-data` volume (`/data/snoozly.db`). To set a shared login, enable `BASIC_AUTH` in `docker-compose.yml`. Download a backup from `/api/export`.

Without Docker (Node 24+, no dependencies): `npm start`. Run the self-check with `npm test`.

## Install on your phone

The web app is a PWA (Progressive Web App), so you can add it to your home screen and it opens like a normal app:

- **Android (Chrome):** menu → *Install app*.
- **iPhone (Safari):** share button → *Add to Home Screen*.

Installing needs HTTPS, except on `localhost`. Put the container behind a reverse proxy with a certificate, for example Caddy, Nginx Proxy Manager, Traefik or a Tailscale/Cloudflare tunnel. HTTPS also enables the browser reminders. The data stays on your server; the app on the phone only shows it.

To tune the wake windows, edit `AGE_TABLE` in `public/predict.js`.

## Home Assistant

`/api/status?baby=1` returns the current state (`awake`, `nap` or `night`) and the next predicted nap or bedtime. Use it as a REST sensor in Home Assistant and send push notifications through the Companion app. A ready-made config is in [examples/homeassistant.yaml](examples/homeassistant.yaml).

## Disclaimer

The predictions come from general age-based wake windows and your own logs. They are not medical advice. Ask your pediatrician if you are worried about your baby's sleep.

## License

MIT, see [LICENSE](LICENSE). Icons are from [Phosphor Icons](https://phosphoricons.com) (MIT).
