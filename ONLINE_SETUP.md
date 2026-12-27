# Shehab Souls — Asynchronous Online Setup

Shehab Souls runs **100% offline by default** with zero external dependencies. Adding a backend URL enables optional asynchronous leaderboards, cloud saves, zone messages, and ghost shadow samples.

---

## 1. Environment Variables

Copy `.env.example` to `.env` and configure:

```env
VITE_ONLINE_API_URL="https://YOUR-PROJECT.supabase.co"
VITE_ONLINE_API_KEY="YOUR_SUPABASE_ANON_KEY"
VITE_ONLINE_PROVIDER="auto" # "auto" | "supabase" | "rest"
```

- Leave `VITE_ONLINE_API_URL` blank to stay strictly in **Offline Mode** (remote calls are disabled automatically).
- `VITE_ONLINE_PROVIDER="auto"` detects Supabase automatically when the URL includes `supabase.co` or `/rest/v1`, otherwise uses the REST contract below.
- Never place service-role keys or private admin secrets in `VITE_*` variables.

---

## 2. Option A: Free Supabase Backend

Create a free project on Supabase, then run this SQL in **SQL Editor**:

```sql
create table if not exists public.shehab_leaderboard (
  player_id text primary key,
  display_name text not null check (char_length(display_name) between 1 and 24),
  clear_time_sec integer not null check (clear_time_sec >= 0),
  deaths integer not null check (deaths >= 0),
  bosses_slain integer not null check (bosses_slain between 0 and 30),
  ng_plus_cycle integer not null default 0,
  level integer not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.shehab_cloud_saves (
  player_id text primary key,
  display_name text not null,
  version integer not null default 1,
  save_data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.shehab_zone_messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  player_id text not null,
  display_name text not null,
  text text not null check (char_length(text) between 3 and 80),
  praises integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_shehab_zone_messages_room
  on public.shehab_zone_messages (room_id, created_at desc);

create table if not exists public.shehab_ghosts (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  player_id text not null,
  display_name text not null,
  duration_sec real not null check (duration_sec > 0),
  samples jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_shehab_ghosts_room
  on public.shehab_ghosts (room_id, created_at desc);

alter table public.shehab_leaderboard enable row level security;
alter table public.shehab_cloud_saves enable row level security;
alter table public.shehab_zone_messages enable row level security;
alter table public.shehab_ghosts enable row level security;

-- Starter anonymous policies (for production, replace with Supabase Auth + auth.uid() checks)
create policy "lb_read" on public.shehab_leaderboard for select using (true);
create policy "lb_upsert" on public.shehab_leaderboard for insert with check (true);
create policy "lb_update" on public.shehab_leaderboard for update using (true);

create policy "saves_read" on public.shehab_cloud_saves for select using (true);
create policy "saves_upsert" on public.shehab_cloud_saves for insert with check (true);
create policy "saves_update" on public.shehab_cloud_saves for update using (true);

create policy "msg_read" on public.shehab_zone_messages for select using (true);
create policy "msg_insert" on public.shehab_zone_messages for insert with check (true);

create policy "ghost_read" on public.shehab_ghosts for select using (true);
create policy "ghost_insert" on public.shehab_ghosts for insert with check (true);
```

Copy your **Project URL** and **anon public key** into `.env`.

> Note: For stricter production privacy on cloud saves, enable Anonymous or Email Auth in Supabase and restrict `shehab_cloud_saves` rows to `auth.uid()`.

---

## 3. Option B: Custom REST API Contract

If `VITE_ONLINE_PROVIDER="rest"`, the client calls these endpoints (sending optional `x-api-key: <VITE_ONLINE_API_KEY>`):

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/leaderboard?metric=fastest_time\|fewest_deaths&limit=50` | Returns `LeaderboardEntry[]` or `{ entries: LeaderboardEntry[] }` |
| `POST` | `/leaderboard` | Upserts a `LeaderboardEntry` JSON body |
| `GET` | `/saves/:playerId` | Returns `{ playerId, updatedAt, saveData }` or `404` |
| `PUT` | `/saves/:playerId` | Stores `{ playerId, displayName, updatedAt, version, saveData }` |
| `GET` | `/messages?roomId=<id>&limit=20` | Returns `ZoneMessage[]` or `{ messages: ZoneMessage[] }` |
| `POST` | `/messages` | Creates `{ roomId, playerId, displayName, text }` |
| `GET` | `/ghosts?roomId=<id>&limit=5` | Returns `GhostRun[]` or `{ ghosts: GhostRun[] }` |
| `POST` | `/ghosts` | Stores `{ roomId, playerId, displayName, durationSec, samples }` |

---

## 4. Testing Online & Offline Modes

1. **Offline Mode (Unconfigured):**
   - Start with `VITE_ONLINE_API_URL` empty.
   - Open **Online** from the Title screen or Pause menu: status displays **Offline**, game stays fully playable, and local rankings/notes cache work with no errors.
2. **Offline-to-Online Queue Flush:**
   - Configure `.env`, open Browser DevTools → **Network** → **Offline**.
   - Submit a leaderboard run or post a zone note — it shows as **queued** and increases the pending badge count.
   - Switch DevTools back to **Online** — the queue flushes automatically and the pending count drops to `0`.
3. **Cloud Save Roundtrip:**
   - Click **Upload Save**, copy your **Player ID**, open an incognito tab or second device, paste it under **Link / Restore ID**, click **Download & Restore**, and confirm.

---

## 5. Capacitor Android Build & Signing Notes

No new native plugins are required; the online client uses standard `fetch`, `localStorage`, and `navigator.onLine`.

```bash
npm install --legacy-peer-deps
npm run build
npx cap sync android
```

### Preventing `INSTALL_FAILED_UPDATE_INCOMPATIBLE`

`scripts/sync-android-config.mjs` automatically configures `signingConfigs.shehabPersistent` and `signingConfigs.shehabRelease` inside `android/app/build.gradle`:

- **Local builds:** Uses `~/.android/debug.keystore` consistently (or `ANDROID_KEYSTORE_PATH` / `-PandroidKeystorePath`), and uses release credentials (`ANDROID_RELEASE_KEYSTORE_PATH`, `ANDROID_RELEASE_STORE_PASSWORD`, `ANDROID_RELEASE_KEY_ALIAS`, `ANDROID_RELEASE_KEY_PASSWORD`) when provided.
- **GitHub Actions CI (`.github/workflows/build-apk.yml`):** Restores a persistent debug keystore via `actions/cache` (or decodes `secrets.ANDROID_KEYSTORE_BASE64` when configured) so consecutive APK releases share the exact same signing certificate and update cleanly in place.
- **Switching from an earlier build:** If a previous `1.0.3` (or earlier) APK was unsigned or signed with a different ephemeral CI keystore, perform **one clean uninstall** (`adb uninstall com.shehab.souls` or uninstall from Android app settings) before installing `1.0.4`. All subsequent builds using the same keystore will install directly as updates without uninstalling.

