# Baby Buddy Rewind

A Spotify-Wrapped-style story of your baby's year, built on the [Baby Buddy](https://github.com/babybuddy/babybuddy) API.
Pick a child and a year, then tap through feeds, sleep, diapers, tummy time, growth and more.

It runs as its own small container next to Baby Buddy. You connect it to Baby Buddy from the web UI.

## Quick start (Docker Compose)

1. Download `docker-compose.yml` from this repo.
2. Start it:

   ```bash
   docker compose up -d
   ```

3. Open http://localhost:3000. On first run it asks for your **Baby Buddy URL** and **API key**
   (Baby Buddy: user menu > **Settings** > **API key**). It tests the connection before saving.
4. Pick a child and a year, and tap play.

The connection is saved for the whole instance, so everyone who opens Rewind sees the same Baby Buddy.
Change it any time with **Connection settings** on the first screen.

### docker-compose.yml

```yaml
services:
  baby-buddy-rewind:
    image: ghcr.io/joeshuff/babybuddy-rewind:latest
    container_name: baby-buddy-rewind
    restart: unless-stopped
    ports:
      - "3000:3000"
    volumes:
      - rewind-data:/data

volumes:
  rewind-data:
```

The `rewind-data` volume holds the saved settings (`/data/config.json`). Without it you would have to re-enter them every time the container is recreated.

## Connecting to Baby Buddy

The URL must be reachable **from the Rewind container**, not just from your browser.

**Baby Buddy in the same compose file.** Add Rewind as another service and use the Baby Buddy service name in the UI, for example `http://babybuddy:8000`:

```yaml
services:
  babybuddy:
    image: lscr.io/linuxserver/babybuddy:latest
    # ... your existing Baby Buddy config ...

  baby-buddy-rewind:
    image: ghcr.io/joeshuff/babybuddy-rewind:latest
    ports:
      - "3000:3000"
    volumes:
      - rewind-data:/data

volumes:
  rewind-data:
```

**Baby Buddy in a different compose project.** Join its network by uncommenting the `networks` lines in `docker-compose.yml` and setting the name to the one from `docker network ls`. Then use the Baby Buddy container name as the host.

**Baby Buddy on another machine.** Use its address, for example `http://192.168.1.50:8000`.

If you see "Baby Buddy rejected the API key", check the key. If you see "Cannot reach Baby Buddy", check the URL and the network.

## Settings

In the UI: Baby Buddy URL, API key, and the unit labels for weight, height and feeding amounts (Baby Buddy stores plain numbers, so match what you log).

The API key is never sent back to the browser once saved. Leave the key field blank when editing to keep the saved key.

### Optional environment variables

You can preset values instead of using the UI. Anything saved in the UI takes precedence.

| Variable | Default | Description |
| --- | --- | --- |
| `BABY_BUDDY_URL` | | Base URL of Baby Buddy as seen from this container. |
| `BABY_BUDDY_API_KEY` | | Baby Buddy API token. |
| `WEIGHT_UNIT` | `kg` | Label shown next to weights. |
| `HEIGHT_UNIT` | `cm` | Label shown next to heights. |
| `AMOUNT_UNIT` | `ml` | Label shown next to feeding amounts. |
| `PORT` | `3000` | Host port Compose publishes (the container always listens on 3000). |
| `DATA_DIR` | `/data` | Where saved settings are stored inside the container. |

To reset to the environment values, delete `config.json` from the data volume and restart.
If you use a bind mount instead of a named volume, make sure the folder is writable by uid 1000 (the `node` user).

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
DATA_DIR=./data node server.js
```

## Using it

Tap the right side (or press the right arrow) to move forward and the left side to go back. Press and hold to pause. Esc closes the story.

## Security

Rewind is meant for a trusted local network. It has no login of its own, so anyone who can open it can see the recap **and change the Baby Buddy connection**. The API key is stored in `/data/config.json` (mode 600) inside the container volume, and the browser only talks to Rewind, which proxies read-only requests to a short list of Baby Buddy endpoints.

Don't expose it to the internet. If you need remote access, put it behind a VPN or a reverse proxy with authentication.
