const storyGrid = document.querySelector("#story-grid");
const selectedCard = document.querySelector("#selected-card");
const featured = document.querySelector("#featured");
const voiceSelect = document.querySelector("#voice");
const generateButton = document.querySelector("#generate");
const statusLine = document.querySelector("#status");
const searchInput = document.querySelector("#search");
const storyCount = document.querySelector("#story-count");
const lyricsList = document.querySelector("#lyrics-list");
const chunkCount = document.querySelector("#chunk-count");
const lyricsView = document.querySelector("#lyrics-view");
const lyricsTitle = document.querySelector("#lyrics-title");
const closeLyrics = document.querySelector("#close-lyrics");
const audioPlayer = document.querySelector("#audio-player");
const playButton = document.querySelector("#play");
const prevButton = document.querySelector("#prev");
const nextButton = document.querySelector("#next");
const micButton = document.querySelector("#mic");
const nowTitle = document.querySelector("#now-title");
const nowSubtitle = document.querySelector("#now-subtitle");
const miniCover = document.querySelector("#mini-cover");
const chunkLabel = document.querySelector("#chunk-label");

let stories = [];
let voices = [];
let selectedStory;
let chunks = [];
let audioUrls = [];
let activeAudioIndex = 0;
let audioContext;
let voiceFilter;

loadStories();

searchInput.addEventListener("input", renderGrid);
generateButton.addEventListener("click", generateAudio);
playButton.addEventListener("click", togglePlay);
prevButton.addEventListener("click", () => jumpToChunk(activeAudioIndex - 1));
nextButton.addEventListener("click", () => jumpToChunk(activeAudioIndex + 1));
micButton.addEventListener("click", openLyrics);
closeLyrics.addEventListener("click", closeLyricsView);
audioPlayer.addEventListener("ended", () => jumpToChunk(activeAudioIndex + 1, true));
audioPlayer.addEventListener("play", () => setPlayIcon("pause"));
audioPlayer.addEventListener("pause", () => setPlayIcon("play"));

async function loadStories() {
  try {
    const response = await fetch("/api/stories");
    const data = await response.json();
    stories = data.stories;
    voices = data.voices;

    voiceSelect.innerHTML = voices.map((voice) =>
      `<option value="${voice.voiceId}">${voice.label} · ${voice.description}</option>`
    ).join("");
    voiceSelect.value = "v_yypgzenx";

    selectedStory = stories.find((story) => story.mode === "full") || stories[0];
    renderGrid();
    await selectStory(selectedStory.id);
  } catch {
    statusLine.textContent = "کہانیاں لوڈ نہیں ہو سکیں۔";
  }
}

function renderGrid() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = stories.filter((story) =>
    `${story.title} ${story.theme} ${story.source}`.toLowerCase().includes(query)
  );

  storyCount.textContent = `${visible.length} stories`;
  storyGrid.innerHTML = visible.map((story) => storyCard(story)).join("");
  storyGrid.querySelectorAll("[data-story-id]").forEach((card) => {
    card.addEventListener("click", () => selectStory(card.dataset.storyId));
  });
}

async function selectStory(storyId) {
  selectedStory = stories.find((story) => story.id === storyId);
  clearAudio();
  statusLine.textContent = "";
  nowTitle.textContent = selectedStory.title;
  nowSubtitle.textContent = `${selectedStory.wordCount} words · ${selectedStory.chunkCount} parts`;
  miniCover.className = coverClass("mini-cover cover", selectedStory);
  miniCover.innerHTML = coverImage(selectedStory);

  const response = await fetch(`/api/stories/${selectedStory.id}/chunks`);
  const data = await response.json();
  chunks = data.chunks;

  renderFeatured();
  renderSelected();
  renderLyrics();
  renderGrid();
  setChunkLabel();
}

function storyCard(story) {
  const selected = selectedStory?.id === story.id ? " selected" : "";
  return `
    <button class="story-card${selected}" data-story-id="${story.id}" type="button">
      <div class="${coverClass("cover", story)}">
        ${coverImage(story)}
        <span>${story.mode === "full" ? "FULL" : "SHORT"}</span>
        <b>${story.title}</b>
      </div>
      <strong>${story.title}</strong>
      <small>${story.source}</small>
      <div class="meta">
        <span>${story.wordCount} words</span>
        <span>${story.chunkCount} parts</span>
      </div>
    </button>
  `;
}

function renderFeatured() {
  featured.innerHTML = `
    <div class="featured-copy">
      <p class="eyebrow">${selectedStory.mode === "full" ? "Featured Full Story" : "Short Story"}</p>
      <h2>${selectedStory.title}</h2>
      <p>${selectedStory.summary}</p>
      <div class="hero-actions">
        <button type="button" id="hero-generate">Generate Audio</button>
      <span dir="ltr">${selectedStory.wordCount} words · ${selectedStory.chunkCount} parts</span>
      </div>
    </div>
    <div class="${coverClass("hero-cover cover", selectedStory)}">
      ${coverImage(selectedStory)}
    </div>
  `;
  document.querySelector("#hero-generate").addEventListener("click", generateAudio);
}

function renderSelected() {
  selectedCard.innerHTML = `
    <div class="${coverClass("detail-cover cover", selectedStory)}">
      ${coverImage(selectedStory)}
    </div>
    <h2>${selectedStory.title}</h2>
    <p>${selectedStory.summary}</p>
    <dl>
      <div><dt>Source</dt><dd>${selectedStory.source}</dd></div>
      <div><dt>Theme</dt><dd>${selectedStory.theme}</dd></div>
      ${selectedStory.image ? `<div><dt>Image</dt><dd><a href="${selectedStory.image.sourceUrl}" target="_blank" rel="noreferrer">Source image</a></dd></div>` : ""}
      <div><dt>Length</dt><dd dir="ltr">${selectedStory.wordCount} words · ${selectedStory.chunkCount} audio parts</dd></div>
    </dl>
  `;
}

function coverClass(baseClass, story) {
  return `${baseClass} cover-${story.id}${story.image ? " has-image" : ""}`;
}

function coverImage(story) {
  if (!story.image) return "";

  return `<img src="${story.image.url}" alt="${story.image.alt}" loading="lazy" onerror="this.remove()">`;
}

function renderLyrics() {
  lyricsTitle.textContent = selectedStory.title;
  chunkCount.textContent = `${chunks.length} parts`;
  lyricsList.innerHTML = chunks.map((chunk) => `
    <button class="lyric-line" type="button" data-chunk-index="${chunk.index}">
      <span>حصہ ${chunk.index + 1}</span>
      <p>${chunk.text}</p>
    </button>
  `).join("");

  lyricsList.querySelectorAll("[data-chunk-index]").forEach((line) => {
    line.addEventListener("click", () => jumpToChunk(Number(line.dataset.chunkIndex)));
  });
  highlightLyric();
}

function openLyrics() {
  lyricsView.hidden = false;
  document.body.classList.add("lyrics-open");
  micButton.classList.add("active");
  enableVoiceFocus();
}

function closeLyricsView() {
  lyricsView.hidden = true;
  document.body.classList.remove("lyrics-open");
  micButton.classList.remove("active");
  disableVoiceFocus();
}

function enableVoiceFocus() {
  if (!audioContext) {
    audioContext = new AudioContext();
    const source = audioContext.createMediaElementSource(audioPlayer);
    voiceFilter = audioContext.createBiquadFilter();
    voiceFilter.type = "highshelf";
    voiceFilter.frequency.value = 1800;
    voiceFilter.gain.value = 4;
    source.connect(voiceFilter);
    voiceFilter.connect(audioContext.destination);
  }

  audioContext.resume();
  voiceFilter.gain.value = 4;
}

function disableVoiceFocus() {
  if (voiceFilter) {
    voiceFilter.gain.value = 0;
  }
}

async function generateAudio() {
  setBusy(true, "Generating...");
  clearAudio();

  try {
    for (const chunk of chunks) {
      statusLine.textContent = `Generating part ${chunk.index + 1} / ${chunks.length}`;
      const response = await fetch("/api/narrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: selectedStory.id,
          voiceId: voiceSelect.value,
          chunkIndex: chunk.index
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Audio generation failed.");
      }

      const cache = response.headers.get("x-audio-cache");
      statusLine.textContent = `${cache === "hit" ? "Cached" : "Generated"} part ${chunk.index + 1} / ${chunks.length}`;
      audioUrls.push(URL.createObjectURL(await response.blob()));
    }

    activeAudioIndex = 0;
    loadActiveAudio();
    await audioPlayer.play();
    statusLine.textContent = "Ready";
  } catch (error) {
    statusLine.textContent = error.message;
  } finally {
    setBusy(false);
  }
}

function togglePlay() {
  if (!audioUrls.length) {
    generateAudio();
    return;
  }

  if (audioPlayer.paused) {
    audioPlayer.play();
  } else {
    audioPlayer.pause();
  }
}

function jumpToChunk(index, autoplay = false) {
  if (index < 0 || index >= audioUrls.length) return;
  activeAudioIndex = index;
  loadActiveAudio();
  if (autoplay) audioPlayer.play();
}

function loadActiveAudio() {
  audioPlayer.src = audioUrls[activeAudioIndex];
  highlightLyric();
  setChunkLabel();
}

function highlightLyric() {
  lyricsList.querySelectorAll(".lyric-line").forEach((line) => {
    line.classList.toggle("active", Number(line.dataset.chunkIndex) === activeAudioIndex);
  });
}

function setChunkLabel() {
  const total = audioUrls.length || chunks.length || 0;
  chunkLabel.textContent = `${total ? activeAudioIndex + 1 : 0} / ${total}`;
}

function clearAudio() {
  for (const url of audioUrls) URL.revokeObjectURL(url);
  audioUrls = [];
  activeAudioIndex = 0;
  audioPlayer.removeAttribute("src");
  setChunkLabel();
}

function setBusy(isBusy, message) {
  generateButton.disabled = isBusy;
  generateButton.textContent = isBusy ? "Generating..." : "Generate Audio";
  if (message) statusLine.textContent = message;
}

function setPlayIcon(icon) {
  playButton.innerHTML = `<svg><use href="#icon-${icon}"></use></svg>`;
}
