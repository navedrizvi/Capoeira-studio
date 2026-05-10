# Mac Host Setup

Use this Mac as an always-on local agent workstation when running long tasks.

## Recommended Settings

1. Keep the Mac plugged in during long local-agent sessions.
2. System Settings -> Battery -> Options -> enable "Prevent automatic sleeping on power adapter when the display is off".
3. Let the display sleep if desired, but keep compute awake.
4. Run Ollama natively on macOS for local model work.

## Temporary Long Runs

Use `caffeinate` for a bounded command:

```bash
caffeinate -dimsu -- ./scripts/collect_artifacts.sh
```

Do not wrap commands that need user input unless you are watching the terminal.
