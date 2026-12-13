# MESSFLOW

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Choose Student, Admin, or Staff on the landing page to enter a seeded demo account. No external service or credentials are required.

## Persistence and integrations

- Admin operations, Analytics, Food Forecast, Flow Simulator, chart views, the landing preview, and camera scanning are loaded on demand; the production build splits React, motion, charting, and QR decoding dependencies into separate chunks.
- Bookings, queue, wallet balances, food quantities, and role sessions use browser local storage and synchronize across tabs. Use **Settings → Reset demo data** to restore the seed.
- Camera QR scanning uses the device camera on `localhost` or HTTPS. If camera access is unavailable or denied, enter the booking code manually.
- Desktop notifications require an explicit browser permission grant in Settings.
- Wallet top-ups create a checkout session through an injectable provider adapter. The included provider is simulated and never charges or adds funds.
- Crowd telemetry defaults to verified demo entry/exit events. To connect a polling endpoint, set `VITE_CROWD_TELEMETRY_URL` to an endpoint returning JSON with numeric `occupied`, `capacity`, `queueLength`, and `waitMinutes` values. It is polled every five seconds; invalid responses are logged and the last valid snapshot is retained.

The included authentication and storage adapters are for local demonstration only. Production deployment requires a secure identity provider, server-side authorization and transactional storage, a payment provider, and an authorized campus telemetry source.
