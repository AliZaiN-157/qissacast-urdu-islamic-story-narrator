import { stories as defaultStories, voices as defaultVoices } from "./stories.js";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import express from "express";

export const MAX_TTS_CHARACTERS = 2500;
export const UPLIFT_TTS_ENDPOINT = "https://api.upliftai.org/v1/synthesis/text-to-speech";
export const UPLIFT_OUTPUT_FORMAT = "MP3_22050_128";
export const DEFAULT_CACHE_DIR = ".audio-cache";

export function findStory(storyId, storyList = defaultStories) {
  return storyList.find((story) => story.id === storyId);
}

export function findVoice(voiceId, voiceList = defaultVoices) {
  return voiceList.find((voice) => voice.voiceId === voiceId);
}

export function getStoryChunks(story) {
  const paragraphs = story.text.trim().split(/\n\s*\n/u);
  const chunks = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const next = current ? `${current}\n\n${paragraph}` : paragraph;

    if (next.length <= MAX_TTS_CHARACTERS) {
      current = next;
    } else {
      if (current) {
        chunks.push(current);
      }

      current = paragraph;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export function validateNarrationRequest(body, options = {}) {
  const storyList = options.stories ?? defaultStories;
  const voiceList = options.voices ?? defaultVoices;
  const story = findStory(body?.storyId, storyList);

  if (!story) {
    return {
      ok: false,
      status: 400,
      message: "Unknown story selected."
    };
  }

  const voice = findVoice(body?.voiceId, voiceList);

  if (!voice) {
    return {
      ok: false,
      status: 400,
      message: "Unknown voice selected."
    };
  }

  const chunks = getStoryChunks(story);
  const chunkIndex = Number.isInteger(body?.chunkIndex) ? body.chunkIndex : 0;

  if (chunkIndex < 0 || chunkIndex >= chunks.length) {
    return {
      ok: false,
      status: 400,
      message: "Unknown story chunk selected."
    };
  }

  if (chunks.some((chunk) => chunk.length > MAX_TTS_CHARACTERS)) {
    return {
      ok: false,
      status: 400,
      message: "Story text has a section over UpliftAI's 2,500 character limit."
    };
  }

  return {
    ok: true,
    story,
    voice,
    text: chunks[chunkIndex],
    chunkIndex,
    chunkCount: chunks.length
  };
}

export function createUpliftRequestBody(story, voice) {
  return {
    voiceId: voice.voiceId,
    text: story.text.trim(),
    outputFormat: UPLIFT_OUTPUT_FORMAT
  };
}

export function createCacheKey({ storyId, voice, chunkIndex, text }) {
  const hash = createHash("sha256").update(text).digest("hex");
  return `${storyId}-${voice.voiceId}-${chunkIndex}-${hash}.mp3`;
}

export function createApp(options = {}) {
  const app = express();
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const cacheDir = options.cacheDir ?? DEFAULT_CACHE_DIR;

  app.use(express.json());
  app.use(express.static("public"));

  app.get("/api/stories", (_request, response) => {
    response.json({
      stories: defaultStories.map(({ text, ...story }) => ({
        ...story,
        chunkCount: getStoryChunks({ ...story, text }).length,
        wordCount: text.trim().split(/\s+/u).filter(Boolean).length
      })),
      voices: defaultVoices
    });
  });

  app.get("/api/stories/:storyId/chunks", (request, response) => {
    const story = findStory(request.params.storyId);

    if (!story) {
      response.status(404).json({ error: "Unknown story selected." });
      return;
    }

    response.json({
      storyId: story.id,
      title: story.title,
      chunks: getStoryChunks(story).map((text, index) => ({
        index,
        text
      }))
    });
  });

  app.post("/api/narrate", async (request, response) => {
    const validated = validateNarrationRequest(request.body);

    if (!validated.ok) {
      response.status(validated.status).json({ error: validated.message });
      return;
    }

    if (!env.UPLIFTAI_API_KEY) {
      response.status(500).json({ error: "UPLIFTAI_API_KEY is not configured." });
      return;
    }

    try {
      const cachePath = join(cacheDir, createCacheKey({
        storyId: validated.story.id,
        voice: validated.voice,
        chunkIndex: validated.chunkIndex,
        text: validated.text
      }));
      const cachedAudio = await readCachedAudio(cachePath);

      if (cachedAudio) {
        sendAudio(response, cachedAudio, validated, "hit");
        return;
      }

      const upliftResponse = await fetchImpl(UPLIFT_TTS_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.UPLIFTAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(createUpliftRequestBody({
          ...validated.story,
          text: validated.text
        }, validated.voice))
      });

      if (!upliftResponse.ok) {
        const error = await readUpliftError(upliftResponse);
        response.status(upliftResponse.status).json({ error });
        return;
      }

      const audio = Buffer.from(await upliftResponse.arrayBuffer());
      const duration = upliftResponse.headers.get("x-uplift-ai-audio-duration");
      await writeCachedAudio(cachePath, audio);
      sendAudio(response, audio, validated, "miss", duration);
    } catch {
      response.status(502).json({ error: "Could not reach UpliftAI Orator." });
    }
  });

  return app;
}

async function readCachedAudio(cachePath) {
  try {
    return await readFile(cachePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

async function writeCachedAudio(cachePath, audio) {
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, audio);
}

function sendAudio(response, audio, validated, cacheStatus, duration) {
  response.type("audio/mpeg");
  response.set("x-audio-cache", cacheStatus);
  response.set("x-story-chunk-index", String(validated.chunkIndex));
  response.set("x-story-chunk-count", String(validated.chunkCount));

  if (duration) {
    response.set("x-uplift-ai-audio-duration", duration);
  }

  response.send(audio);
}

async function readUpliftError(upliftResponse) {
  try {
    const data = await upliftResponse.json();
    return data.message ?? data.error ?? "UpliftAI request failed.";
  } catch {
    return "UpliftAI request failed.";
  }
}
