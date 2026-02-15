# Agent Mission Control — Raycast Extension

Monitor and control your OpenClaw agent squad from Raycast.

## Features

- **Squad Agents**: View status of 6-agent company (CEO, Dev, Marketing, Support, Finance, Ops)
- **Existing Agents**: Monitor cron jobs and config agents
- **Live Sessions**: See currently running sessions
- **Quick Actions**: Wake agents, view inbox, check logs

## Installation

```bash
cd ~/clawd/raycast/agent-mission-control
npm install
npm run build
# Then: Import into Raycast
```

## Development

```bash
npm run dev
```

## Data Sources

- Squad agents: `~/clawd/agents/squad/`
- Cron jobs: `~/.openclaw/cron/jobs.json`
- Live sessions: `openclaw status`
