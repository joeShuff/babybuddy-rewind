# Baby Buddy Rewind

A Spotify-Wrapped-style story of your baby's year, powered by the Baby Buddy API.

1. Edit `docker-compose.yml`: set `BABY_BUDDY_URL` and `BABY_BUDDY_API_KEY`.
2. `docker compose up -d --build`
3. Open http://localhost:3000, pick a child and a year, tap play.

The API key stays on the server; the browser only talks to this container, which proxies read-only GETs to Baby Buddy.
Keep it on your LAN or behind your reverse proxy auth, since anyone who can open it can see the rewind.

Navigation: tap right/left (or arrow keys) to move, press and hold to pause.
