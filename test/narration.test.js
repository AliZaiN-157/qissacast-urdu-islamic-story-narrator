import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  MAX_TTS_CHARACTERS,
  createUpliftRequestBody,
  createApp,
  createCacheKey,
  findStory,
  findVoice,
  getStoryChunks,
  validateNarrationRequest
} from "../src/narration.js";
import { stories, voices } from "../src/stories.js";

test("bundled stories come from the Urdu research selections and can include full-length narration", () => {
  assert.ok(stories.length >= 10);
  assert.ok(stories.some((story) => story.id === "yusuf-sabr"));
  assert.ok(stories.some((story) => story.mode === "full"));
  assert.ok(stories.every((story) => story.source.includes("قرآن") || story.source.includes("صحیح")));
});

test("every bundled story has a sourced visual asset", () => {
  assert.ok(stories.every((story) => story.image?.url));
  assert.ok(stories.every((story) => story.image?.sourceUrl));
  assert.ok(stories.every((story) => story.image?.alt));
});

test("findStory and findVoice return allowlisted records", () => {
  assert.equal(findStory("ashab-e-kahf").title, "اصحابِ کہف");
  assert.equal(findVoice("v_yypgzenx").label, "Dada Jee");
});

test("validateNarrationRequest accepts a known story and known voice", () => {
  const result = validateNarrationRequest({
    storyId: "ibrahim-fire",
    voiceId: "v_yypgzenx"
  });

  assert.equal(result.ok, true);
  assert.equal(result.story.id, "ibrahim-fire");
  assert.equal(result.voice.voiceId, "v_yypgzenx");
});

test("validateNarrationRequest rejects unknown stories and voices", () => {
  assert.deepEqual(validateNarrationRequest({
    storyId: "unknown",
    voiceId: "v_yypgzenx"
  }), {
    ok: false,
    status: 400,
    message: "Unknown story selected."
  });

  assert.deepEqual(validateNarrationRequest({
    storyId: "ibrahim-fire",
    voiceId: "unknown"
  }), {
    ok: false,
    status: 400,
    message: "Unknown voice selected."
  });
});

test("getStoryChunks splits long stories into UpliftAI-safe parts", () => {
  const longStory = findStory("full-yusuf");
  const chunks = getStoryChunks(longStory);

  assert.ok(longStory.text.length > MAX_TTS_CHARACTERS);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= MAX_TTS_CHARACTERS));
  assert.equal(chunks.join("\n\n"), longStory.text.trim());
});

test("validateNarrationRequest accepts a valid chunk index for long stories", () => {
  const result = validateNarrationRequest({
    storyId: "full-yusuf",
    voiceId: "v_yypgzenx",
    chunkIndex: 1
  });

  assert.equal(result.ok, true);
  assert.equal(result.chunkIndex, 1);
  assert.ok(result.chunkCount > 1);
  assert.ok(result.text.length <= MAX_TTS_CHARACTERS);
});

test("validateNarrationRequest rejects invalid chunk indexes", () => {
  assert.deepEqual(validateNarrationRequest({
    storyId: "full-yusuf",
    voiceId: "v_yypgzenx",
    chunkIndex: 999
  }), {
    ok: false,
    status: 400,
    message: "Unknown story chunk selected."
  });
});

test("validateNarrationRequest rejects unsplittable stories over the UpliftAI character limit", () => {
  const oversized = {
    id: "too-long",
    text: "ا".repeat(MAX_TTS_CHARACTERS + 1)
  };

  const result = validateNarrationRequest({
    storyId: "too-long",
    voiceId: "v_yypgzenx"
  }, {
    stories: [oversized],
    voices
  });

  assert.deepEqual(result, {
    ok: false,
    status: 400,
    message: "Story text has a section over UpliftAI's 2,500 character limit."
  });
});

test("createUpliftRequestBody uses the selected voice and MP3 output format", () => {
  const story = findStory("three-men-cave");
  const voice = findVoice("v_yypgzenx");

  assert.deepEqual(createUpliftRequestBody(story, voice), {
    voiceId: "v_yypgzenx",
    text: story.text.trim(),
    outputFormat: "MP3_22050_128"
  });
});

test("POST /api/narrate rejects requests when UPLIFTAI_API_KEY is missing", async () => {
  const app = createApp({
    env: {},
    fetchImpl: async () => {
      throw new Error("fetch should not be called");
    }
  });

  const response = await fetch(await listen(app), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storyId: "ashab-e-kahf",
      voiceId: "v_yypgzenx"
    })
  });

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: "UPLIFTAI_API_KEY is not configured."
  });
});

test("POST /api/narrate forwards MP3 audio from UpliftAI", async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), "story-audio-cache-"));
  test.after(() => rm(cacheDir, { recursive: true, force: true }));

  const audio = new Uint8Array([1, 2, 3, 4]);
  let outbound;
  const app = createApp({
    cacheDir,
    env: { UPLIFTAI_API_KEY: "sk_test" },
    fetchImpl: async (url, options) => {
      outbound = { url, options };
      return new Response(audio, {
        status: 200,
        headers: {
          "content-type": "audio/mpeg",
          "x-uplift-ai-audio-duration": "1234"
        }
      });
    }
  });

  const response = await fetch(await listen(app), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storyId: "three-men-cave",
      voiceId: "v_yypgzenx",
      chunkIndex: 0
    })
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.equal(response.headers.get("x-uplift-ai-audio-duration"), "1234");
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), audio);
  assert.equal(outbound.url, "https://api.upliftai.org/v1/synthesis/text-to-speech");
  assert.equal(outbound.options.headers.Authorization, "Bearer sk_test");
  assert.equal(JSON.parse(outbound.options.body).voiceId, "v_yypgzenx");
  assert.equal(response.headers.get("x-story-chunk-index"), "0");
  assert.equal(response.headers.get("x-story-chunk-count"), "1");
});

test("POST /api/narrate caches generated MP3 and reuses it on repeat", async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), "story-audio-cache-"));
  test.after(() => rm(cacheDir, { recursive: true, force: true }));

  const audio = new Uint8Array([9, 8, 7, 6]);
  let fetchCalls = 0;
  const app = createApp({
    cacheDir,
    env: { UPLIFTAI_API_KEY: "sk_test" },
    fetchImpl: async () => {
      fetchCalls += 1;
      return new Response(audio, {
        status: 200,
        headers: { "content-type": "audio/mpeg" }
      });
    }
  });

  const body = JSON.stringify({
    storyId: "full-yusuf",
    voiceId: "v_yypgzenx",
    chunkIndex: 0
  });

  const first = await fetch(await listen(app), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body
  });
  const second = await fetch(await listen(app), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body
  });

  assert.equal(first.headers.get("x-audio-cache"), "miss");
  assert.equal(second.headers.get("x-audio-cache"), "hit");
  assert.equal(fetchCalls, 1);
  assert.deepEqual(new Uint8Array(await second.arrayBuffer()), audio);
});

test("createCacheKey changes when narration text changes", () => {
  const voice = findVoice("v_yypgzenx");
  const keyA = createCacheKey({
    storyId: "story",
    voice,
    chunkIndex: 0,
    text: "الف"
  });
  const keyB = createCacheKey({
    storyId: "story",
    voice,
    chunkIndex: 0,
    text: "ب"
  });

  assert.notEqual(keyA, keyB);
  assert.match(keyA, /^story-v_yypgzenx-0-[a-f0-9]{64}\.mp3$/);
});

test("GET /api/stories returns public story and voice metadata", async () => {
  const app = createApp();
  const response = await fetch(await listen(app, "/api/stories"));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.ok(data.stories.length >= 10);
  assert.equal(data.stories[0].text, undefined);
  assert.equal(typeof data.stories[0].image.url, "string");
  assert.equal(typeof data.stories[0].image.sourceUrl, "string");
  assert.equal(typeof data.stories.find((story) => story.id === "full-yusuf").chunkCount, "number");
  assert.ok(data.voices.some((voice) => voice.voiceId === "v_yypgzenx"));
});

test("GET /api/stories/:id/chunks returns lyrics-style chunk text", async () => {
  const app = createApp();
  const response = await fetch(await listen(app, "/api/stories/full-yusuf/chunks"));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.storyId, "full-yusuf");
  assert.ok(data.chunks.length > 1);
  assert.ok(data.chunks.every((chunk) => chunk.text.length <= MAX_TTS_CHARACTERS));
});

async function listen(app, path = "/api/narrate") {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();

  test.after(() => {
    server.close();
  });

  return `http://127.0.0.1:${port}${path}`;
}
