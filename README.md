# Auto Librarian

AI-powered Obsidian plugin that organizes your notes, removes daily-log clutter, and links related content via semantic search.

## Features

- **Organize All** — AI classifies notes into vault categories, cleans up daily-log entries, and suggests wiki links
- **Analyze Current Note** — see category, log ratio, and AI summary for the active note
- **Scan Log Notes** — find notes with high daily-log content
- **Find Related** — semantic similarity search using free embedding model
- **Chat with Librarian** — ask questions about your vault in natural language
- **5-minute cooldown** on full organization to avoid excessive API calls

## Setup

1. Install the plugin: copy `main.js`, `manifest.json`, `styles.css` to `.obsidian/plugins/auto-librarian/`
2. Enable it in Obsidian Settings → Community Plugins
3. Go to plugin settings and configure:
   - **API Key** — get one free at [SiliconFlow](https://cloud.siliconflow.cn)
   - **API Base URL** — defaults to `https://api.siliconflow.cn/v1` (compatible with any OpenAI-style API)
   - **Chat Model** — defaults to `deepseek-ai/DeepSeek-V4-Flash`
   - **Embedding Model** — defaults to `BAAI/bge-m3` (free)

## Usage

- **Status bar**: click `📚 Auto Librarian` at the bottom of Obsidian
- **Command palette**: `Ctrl+P` → search "Auto Librarian"
- **Ribbon icon**: 📚 book icon in the left sidebar

## Security

- No hardcoded API keys, tokens, or personal paths
- All configuration is stored via Obsidian's standard plugin settings
- API key never leaves your machine
- `.gitignore` excludes `data.json` (plugin settings) and `node_modules/`

## Build from source

```bash
git clone <this-repo>
cd obsidian-auto-librarian
npm install
npm run build
```

## License

MIT