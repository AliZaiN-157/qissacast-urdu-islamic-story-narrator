# Urdu Story Narrator Design

## Goal

Build a first version of an Islamic story narrator app where the user chooses a vetted Urdu story and generates playable Urdu narration with UpliftAI Orator.

## Sources

- UpliftAI Orator quickstart: https://docs.upliftai.org/orator
- UpliftAI voices: https://docs.upliftai.org/orator_voices
- UpliftAI request limits: https://docs.upliftai.org/orator_limits

## Scope

The app will be a local web app with:

- A story picker with three starter Islamic stories in Urdu script.
- A voice picker, defaulting to UpliftAI's storytelling-friendly `Dada Jee` voice, `v_yypgzenx`.
- A generate button that requests narration.
- Loading, success, and error states.
- An audio player for the generated MP3.

Out of scope for this first version:

- Realtime voice chat.
- User-uploaded stories.
- Persistent accounts or saved audio history.
- Multi-chunk long-form book narration.

## UpliftAI Integration

The backend will call:

`POST https://api.upliftai.org/v1/synthesis/text-to-speech`

Request body:

```json
{
  "voiceId": "v_yypgzenx",
  "text": "Urdu story text",
  "outputFormat": "MP3_22050_128"
}
```

The API returns audio content, so the backend will stream or buffer the MP3 response and return it to the frontend with an `audio/mpeg` content type.

UpliftAI documents a 2,500-character limit per text-to-speech request. The first version will keep every bundled story below that limit. Chunking can be added later if full book chapters are needed.

The API key will be read from `UPLIFTAI_API_KEY` on the server only. It will never be exposed to the browser.

## Architecture

Use a minimal Node/Express app:

- `server.js` serves the frontend and exposes `POST /api/narrate`.
- `src/stories.js` contains the vetted story data and voice options.
- Static frontend files render the picker, call the narration endpoint, and play the returned audio blob.

This avoids a heavy framework while still protecting the API key.

## Data Flow

1. User selects a story and voice.
2. Frontend sends `{ "storyId": "...", "voiceId": "..." }` to `POST /api/narrate`.
3. Backend validates the story and voice against local allowlists.
4. Backend sends the story text to UpliftAI Orator.
5. Backend returns MP3 bytes to the frontend.
6. Frontend creates an object URL and loads it into an `<audio controls>` element.

## Urdu Storytelling Style

Stories will be written in Urdu script with a warm narrator tone. The text will use short sentences, natural pauses through punctuation, and clear moral endings. Proper Islamic adab will be preserved by avoiding dramatized claims about Allah, prophets, or unseen matters beyond well-known moral framing.

## Error Handling

The backend will return clear JSON errors for:

- Missing `UPLIFTAI_API_KEY`.
- Unknown story or voice.
- Story text over 2,500 characters.
- UpliftAI request failure, including status codes such as 400, 401, 429, or 500.

The frontend will show a concise message and keep the selected story intact so the user can retry.

## Testing

The first implementation should include:

- A small Node test for story/voice validation and character-limit checks.
- A manual browser check for selecting each story, generating narration, and replaying audio.

Live UpliftAI audio generation requires a real API key, so automated tests will avoid calling the external API.
