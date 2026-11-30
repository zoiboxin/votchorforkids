# Game skills

This is a three.js browser game. For any game-development task, read `.agents/skills/router/SKILL.md` first, then only the skills it selects from `.agents/skills/`. Skills are synced from https://github.com/gamedev-skills/awesome-gamedev-agent-skills (checked 2026-11-11, three.js r187; this project pins three ^0.186, so keep the pinned release unless asked to upgrade).

Specialist agents live in `.kiro/agents/`: game-feel-audio, world-graphics, gameplay-ai, perf-saves.

Verify changes with `npx tsc --noEmit`, `npm run lint`, and the headless scripts in `scripts/`. Run the game with `bash scripts/run-local.sh` and open http://localhost:81.
