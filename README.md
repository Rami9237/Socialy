# Local Loop

Local Loop is a first-draft web prototype for a map-first activity planning app. It is aimed at foreigners and locals who want to discover nearby places, publish activity invitations, join plans, and open a planning chat once enough people have joined.

## What is included

- Map-first activity board with nearby invitation markers.
- Browser geolocation flow with a demo-location fallback.
- Activity filters for sports, social, culture, and food.
- Invite creation flow for a host to publish a plan.
- Join flow that unlocks a planning chat when the required number of people is reached.
- Local persistence through `localStorage` so created invites and messages survive refreshes.

## Run locally

Because browser geolocation works best on `localhost`, serve the folder instead of opening the file directly:

```bash
python -m http.server 5173 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:5173
```

## Product notes

This draft uses a custom rendered demo map and seeded activity data. The next implementation pass should decide:

- Map provider: Google Maps, Mapbox, HERE, or OpenStreetMap-based tiles.
- Backend: Supabase, Firebase, custom API, or another realtime stack.
- Authentication and profiles for hosts, guests, and trust signals.
- Activity model: categories, capacity, time windows, location privacy, cancellation rules.
- Realtime chat and notifications.
- Moderation, reporting, and anti-spam controls.
- Native mobile strategy: responsive web/PWA first, React Native later, or native from day one.
