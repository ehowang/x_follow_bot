# x-follow-bot

[English](README.md) | [中文](README.zh-CN.md)

A CLI tool built with TypeScript and Playwright to follow X/Twitter users from a list in a human-like manner, respecting platform rules and rate limits.

## Features

- Human-like interaction (smooth scrolling, reading pauses, mouse movements)
- Multiple speed modes to avoid detection and rate limits
- Support for multiple input file formats
- Session persistence (only login once)
- Progress tracking with resume capability
- Export your current following list

## Installation

```bash
npm install
npm run build
```

## First-Time Setup

On the first run, the tool will open a browser window and wait for you to log in to X. Once logged in, the session will be saved to `~/.x-follow-bot/browser-profile` and used for future runs.

## Usage

### Follow Users

Follow users from a text file or stdin.

```bash
# Follow users from a file
npm run dev -- follow -f users.txt

# Follow users with a specific mode (default: normal)
npm run dev -- follow -f users.txt --mode safe

# Resume a previous session
npm run dev -- follow --resume

# Shuffle the user list before starting
npm run dev -- follow -f users.txt --shuffle

# Dry run (checks user status without clicking follow)
npm run dev -- follow -f users.txt --dry-run
```

### Export Following List

Export your current following list to a file.

```bash
# Export to txt (default)
npm run dev -- export -o my_following.txt

# Export to json or csv
npm run dev -- export --format json -o following.json
```

### Status and Reset

```bash
# Show current progress
npm run dev -- status

# Clear saved progress
npm run dev -- reset
```

## Speed Modes

| Mode | Follows/Hour | Delay Range | Daily Cap | Break Interval |
|------|--------------|-------------|-----------|----------------|
| fast | ~40 | 60 - 120s | 400 | Every 30 follows |
| normal | ~25 | 120 - 180s | 300 | Every 25 follows |
| safe | ~15 | 180 - 300s | 200 | Every 20 follows |
| stealth | ~8 | 300 - 600s | 100 | Every 15 follows |

## Input File Formats

The tool supports two common list formats:

### Simple List
```text
@username1
@username2
username3
```

### Numbered List
```text
1. @username1
2. @username2
3. username3
```

## Human-Like Behavior

To protect your account, the bot mimics realistic human browsing patterns. Each profile visit randomly performs 3-6 actions from:

| Action | Probability | Description |
|--------|-------------|-------------|
| Scroll down | 30% | Scroll through posts |
| Read post | 20% | Pause to read content |
| Click post | 10% | Open a tweet, read replies, go back |
| Scroll up | 8% | Scroll back to re-read |
| Click image | 8% | View image fullscreen, then close |
| Mouse wander | 8% | Random cursor movement |
| Watch video | 6% | Hover on video to watch |
| Hover avatar | 5% | Hover over profile picture |
| Pause | 5% | Random distraction pause |

Additional behaviors:
- Gaussian distribution for delays between follows
- Mandatory breaks (5-15 minutes) after a set number of follows
- 60% chance to scroll back to top before following

## Important Notes

- **Rate Limits**: X enforces a hard limit of approximately 400 follows per day. Exceeding this may trigger account restrictions.
- **Data Storage**: Progress is saved to `data/progress.json`.
- **Logs**: Detailed activity logs can be found in the `logs/` directory.
