# Baby Buddy Rewind

A Spotify-Wrapped-style story of your baby's year, built on the [Baby Buddy](https://github.com/babybuddy/babybuddy) API.
Pick a child and a year, then tap through feeds, sleep, diapers, tummy time, growth and more.

It runs as its own small container next to Baby Buddy and only needs a Baby Buddy URL and API key.

## Quick start (Docker Compose)

1. Get your API key from Baby Buddy: user menu > **Settings** > **API key**.
2. Download `docker-compose.yml` and `.env.example` from this repo, then copy the example:

   ```bash
   cp .env.example .env
   ```

3. Edit `.env`: set `BABY_BUDDY_URL` and `BABY_BUDDY_API_KEY`.
4. Start it:

   ```bash
   docker compose up -d
   ```

5. Open http://localhost:3000, pick a child and a year, and tap play.

### docker-compose.yml

```yaml
services:
  baby-buddy-rewind:
    image: ghcr.io/joeshuff/babybuddy-rewind:latest
    container_name: baby-buddy-rewind
    restart: unless-stopped
    ports:
      - "${PORT:-3000}:3000"
    environment:
      BABY_BUDDY_URL: ${BABY_BUDDY_URL:?Set BABY_BUDDY_URL in .env}
      BABY_BUDDY_API_KEY: ${BABY_BUDDY_API_KEY:?Set BABY_BUDDY_API_KEY in .env}
      WEIGHT_UNIT: ${WEIGHT_UNIT:-kg}
      HEIGHT_UNIT: ${HEIGHT_UNIT:-cm}
      AMOUNT_UNIT: ${AMOUNT_UNIT:-ml}
```

The key lives in `.env`, which is git-ignored, so it never ends up in the repo.

## Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `BABY_BUDDY_URL` | yes | | Base URL of Baby Buddy as seen from this container, with no trailing path. |
| `BABY_BUDDY_API_KEY` | yes | | Baby Buddy API token. |
| `WEIGHT_UNIT` | no | `kg` | Label shown next to weights. Baby Buddy stores plain numbers, so match what you log. |
| `HEIGHT_UNIT` | no | `cm` | Label shown next to heights. |
| `AMOUNT_UNIT` | no | `ml` | Label shown next to feeding amounts. |
| `PORT` | no | `3000` | Host port Compose publishes (the container always listens on 3000). |

## Connecting to Baby Buddy

**Baby Buddy in the same compose file.** Add Rewind as another service and use the Baby Buddy service name in the URL:

```yaml
services:
  babybuddy:
    image: lscr.io/linuxserver/babybuddy:latest
    # ... your existing Baby Buddy config ...

  baby-buddy-rewind:
    image: ghcr.io/joeshuff/babybuddy-rewind:latest
    ports:
      - "3000:3000"
    environment:
      BABY_BUDDY_URL: http://babybuddy:8000
      BABY_BUDDY_API_KEY: ${BABY_BUDDY_API_KEY}
```

**Baby Buddy in a different compose project.** Join its network by uncommenting the `networks` lines in `docker-compose.yml` and setting the name to the one from `docker network ls`, then use the container name as the host in `BABY_BUDDY_URL`.

**Baby Buddy on another machine.** Use its address, for example `http://192.168.1.50:8000`. Make sure the container can reach it.

If you see "Baby Buddy rejected the API key", check the key. If you see "Cannot reach Baby Buddy", check the URL and the network.

## Image tags

Images are published to `ghcr.io/joeshuff/babybuddy-rewind`.

| Tag | What it is |
| --- | --- |
| `latest` | The most recent release. |
| `1.2.3`, `1.2` | A specific release. |
| `edge` | The newest commit on `main`. May be unstable. |

To update: `docker compose pull && docker compose up -d`.

## Build from source

In `docker-compose.yml`, comment out the `image:` line and uncomment `build: .`, then:

```bash
docker compose up -d --build
```

Or run without Docker (Node 18+):

```bash
BABY_BUDDY_URL=http://localhost:8000 BABY_BUDDY_API_KEY=your-key node server.js
```

## Using it

Tap the right side (or press the right arrow) to move forward and the left side to go back. Press and hold to pause. Esc closes the story.

## Security

The API key stays on the server. The browser only talks to this container, which proxies read-only GET requests to a short list of Baby Buddy endpoints.

There is no login on Rewind itself, so anyone who can open it can see your baby's recap. Keep it on your home network, or put it behind a reverse proxy with authentication.
