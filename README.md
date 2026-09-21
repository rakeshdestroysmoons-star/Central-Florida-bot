# Florida Management

A full moderation, session-management, and staff-tooling Discord bot, built with discord.js v14. Runs both `-prefix` commands and `/slash` commands in one bot.

## Setup

Requires Node.js 18+.

```bash
npm install
cp .env.example .env
```

Fill in `.env` — every value is documented with a comment explaining what it is and where to find it. At minimum you need `DISCORD_TOKEN`. Slash commands additionally need `CLIENT_ID` and `GUILD_ID`.

Register slash commands (run once, and again whenever a slash command changes):
```bash
npm run deploy-slash
```

Start the bot:
```bash
npm start
```

## Prefix commands (`-`)

| Command | Aliases | What it does |
|---|---|---|
| `-snipe [n]` | `-s` | Shows the most recently deleted message (2hr retention). |
| `-clearsnipe` | `-cs` | Wipes stored deletions for the channel. |
| `-mute @user [reason]` | | Toggles a voice mute. |
| `-timeout @user <duration> [reason]` | `-to` | Times a user out (`10m`, `2h`, `1d`, `1w`, max 28 days). |
| `-rto @user [reason]` | `-unto` | Clears an active timeout early. |
| `-kick @user [reason]` | | Kicks a member. |
| `-softban @user [reason]` | | Bans (purges messages) then immediately unbans. |
| `-ban @user [reason]` | | Bans permanently. |
| `-jail @user [reason]` | | Strips manageable roles, applies a locked "Jailed" role. Blocked if the target outranks the executor or the bot. |
| `-unjail @user [reason]` | | Restores roles stashed by `-jail`. |
| `-role @user <name>` | | Toggles a role by fuzzy/partial name match (typo-tolerant). |
| `-purge <amount>` | `-p` | Bulk-deletes messages, logs a transcript file to the message log channel. |
| `-ping` | | Shows bot + API latency. |

## Slash commands (`/`)

**Sessions:** `/ssp` (start-up vote), `/ssu` (session startup, live-updates player/queue counts every minute), `/ssd` (session shutdown, shows largest queue/longest session ever).

**Server execution:** `/serverexecute` runs real in-game ER:LC commands via the PRC API.

**HR/staff tooling:** `/retire`, `/reinstate`, `/staffinfraction` (with ⚙️ edit / 🗑️ revoke buttons), `/staffreview`, `/trainerreview`, `/verbalwarning`, `/applicationresult` (auto-creates a Feedback thread), `/grantrp`.

**Community:** `/suggest`, `/staffsuggestion` (staff-only, auto-threaded), `/stafffeedback` (running average rating), `/feedbackadmin` (delete an entry by message ID).

**Tickets:** Florida Management watches for new channels landing in `MANAGEMENT_TICKETS_CATEGORY_ID` / `GENERAL_TICKETS_CATEGORY_ID` (created by ticketbot.xyz) and posts a numbered ticket embed + reason dropdown into them.

## Rank gating

Two roles gate access, checked as "this role or higher" by position in your server's role list:
- `JUNIOR_MOD_ROLE_ID` — Staff Team+ (`/grantrp`, `/staffsuggestion`)
- `HIGH_RANK_ROLE_ID` — High Rank/Internal Affairs+ (most HR commands, session commands, infraction review)

## ERLC / PRC API

Needs `PRC_SERVER_KEY` from your ER:LC private server settings. The API lives at `api.erlc.gg/v2` (the old `api.policeroleplay.community/v1` domain is dead). Without a key, `/ssu`/`/ssd` still work but show `?` for live stats.

## Data persistence

Everything in `data/*.json` persists across restarts: jail records, infractions, suggestions, feedback, ERLC session stats, ticket counter. Don't delete these while anyone's actively jailed or mid-session — you'll lose the ability to auto-restore.

## Hosting

Currently designed to run anywhere Node.js runs — a VPS (Hetzner recommended), a always-on PC, etc. Use `pm2` for auto-restart on crash/reboot:
```bash
npm install -g pm2
pm2 start index.js --name florida-management
pm2 save
pm2 startup
```
