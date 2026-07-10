# QissaCast — Urdu Islamic Story Narrator

QissaCast is a local web app for exploring Islamic stories in Urdu and generating clear MP3 narration with UpliftAI Orator. It includes short retellings and longer stories that are divided into safe narration chunks and played in sequence.

> The stories are original Urdu retellings based on the Quran and authentic Hadith sources. This project is an educational storytelling aid, not a substitute for the source texts or scholarly guidance.

## Preview

### Product demo

[![QissaCast product demo preview](docs/demo-video/qissacast-product-demo-preview.gif)](docs/demo-video/qissacast-product-demo.mp4)

[Watch the full product demo video](docs/demo-video/qissacast-product-demo.mp4)

### Story library

![QissaCast story library dashboard](docs/images/app-dashboard.png)

### Full Urdu story text

![QissaCast full Urdu story text view](docs/images/story-text.png)

### Narration pipeline dashboard

![QissaCast narration pipeline analytics](docs/images/analytics-dashboard.png)

## Features

- Urdu story library with short and full-length selections
- Quran and Sahih Hadith source references for every story
- Three Urdu narration voice choices
- Automatic splitting below UpliftAI's 2,500-character request limit
- Sequential playback with synchronized story text
- Local MP3 caching to avoid duplicate narration requests
- Responsive dark interface with right-to-left Urdu presentation

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- An [UpliftAI](https://upliftai.org/) API key for live narration

## Getting Started

1. Install dependencies:

   ```powershell
   npm.cmd install
   ```

2. Copy the example environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Add your API key to `.env`:

   ```dotenv
   UPLIFTAI_API_KEY=sk_api_your_key_here
   ```

4. Start the app:

   ```powershell
   npm.cmd start
   ```

5. Open [http://localhost:3000](http://localhost:3000).

You can also provide the key only for the current PowerShell session:

```powershell
$env:UPLIFTAI_API_KEY="sk_api_your_key_here"
npm.cmd start
```

## Tests

```powershell
npm.cmd test
```

The automated tests mock UpliftAI calls. Live audio generation occurs only when the running app has a valid `UPLIFTAI_API_KEY`.

## Project Structure

```text
.
├── public/                 # Browser UI, styles, scripts, and favicons
├── src/                    # Stories, images, full scripts, and narration logic
├── test/                   # Node test suite
├── docs/
│   ├── images/             # Curated GitHub screenshots
│   ├── research/           # Story research and image-source notes
│   └── superpowers/        # Design specifications and implementation plans
├── server.js               # Express server and API entry point
├── package.json
└── .env.example
```

## Story Sources

The selections and retelling guardrails are documented in:

- [Urdu story research](docs/research/islamic-stories-research-urdu.md)
- [English story research](docs/research/islamic-stories-research.md)
- [Story image sources](docs/research/islamic-stories-image-links.md)

Short scripts are sent as one narration request. Full scripts are split into ordered chunks below the UpliftAI text-to-speech limit.

## Local and Generated Files

The repository ignores secrets and generated development files, including:

- `.env`
- `.audio-cache/`
- `.playwright-mcp/`
- `node_modules/`
- `demo-video/`
- `*.log`

Never commit an API key. Generated MP3 files remain in `.audio-cache/` and are reused for matching story, voice, and chunk requests.

## License

No license has been added yet. Add one before permitting reuse or redistribution.
