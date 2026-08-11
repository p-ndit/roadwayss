const tracks = [
  { title: "Safar Ka Suroor", artist: "Roadways Radio", duration: 214 },
  { title: "Raat Ki Raah", artist: "Highway Sessions", duration: 192 },
  { title: "Manzil", artist: "Roadways Radio", duration: 237 },
];

let trackIndex = 0;
let currentTime = 0;
let playing = false;
let timer;
let muted = false;

const clock = document.querySelector("#clock");
const period = document.querySelector("#period");
const onlineCount = document.querySelector("#online-count");
const seek = document.querySelector("#seek");
const elapsed = document.querySelector("#elapsed");
const duration = document.querySelector("#duration");
const playButton = document.querySelector("#play");
const title = document.querySelector("#track-title");
const artist = document.querySelector("#track-artist");

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?(AM|PM)/, "");
  period.textContent = now.getHours() >= 12 ? "PM" : "AM";
}

function renderPlayer() {
  const track = tracks[trackIndex];
  seek.max = track.duration;
  seek.value = currentTime;
  seek.style.setProperty("--progress", `${(currentTime / track.duration) * 100}%`);
  elapsed.textContent = formatTime(currentTime);
  duration.textContent = formatTime(track.duration);
  title.textContent = track.title;
  artist.textContent = track.artist;
  playButton.textContent = playing ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
}

function stopTimer() { window.clearInterval(timer); }
function togglePlay() {
  playing = !playing;
  stopTimer();
  if (playing) {
    timer = window.setInterval(() => {
      currentTime += 1;
      if (currentTime >= tracks[trackIndex].duration) nextTrack();
      renderPlayer();
    }, 1000);
  }
  renderPlayer();
}
function changeTrack(direction) {
  trackIndex = (trackIndex + direction + tracks.length) % tracks.length;
  currentTime = 0;
  renderPlayer();
}
function nextTrack() { changeTrack(1); }

document.querySelector("#play").addEventListener("click", togglePlay);
document.querySelector("#next").addEventListener("click", () => changeTrack(1));
document.querySelector("#previous").addEventListener("click", () => changeTrack(-1));
seek.addEventListener("input", () => { currentTime = Number(seek.value); renderPlayer(); });
document.querySelector("#mute").addEventListener("click", (event) => {
  muted = !muted;
  event.currentTarget.textContent = muted ? "×" : "⌁";
  event.currentTarget.setAttribute("aria-label", muted ? "Unmute ambient audio" : "Mute ambient audio");
});
updateClock();
renderPlayer();
window.setInterval(updateClock, 1000);
window.setInterval(() => { onlineCount.textContent = 24 + Math.floor(Math.random() * 13); }, 7000);
