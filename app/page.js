"use client";

import { useEffect, useRef, useState } from "react";

// Each language streams its own YouTube playlist. Paste the playlist id from a
// playlist URL (…/playlist?list=THIS_PART). A language with an empty id stays
// disabled in the picker instead of loading an empty player.
const languages = [
  { code: "hi", label: "हिंदी", playlistId: "PLeatb7hupNV_AWUl_7ttbsKeCQh8tF5N4" },
  { code: "pa", label: "ਪੰਜਾਬੀ", playlistId: "PLzeOrUgOit3nj3z1fTcf1bdUg7C3z3yFg" },
  { code: "bho", label: "भोजपुरी", playlistId: "PLJ3M6AoVR-gZtOkB4v-_XgzYQz_6UQssJ" },
];

const languageKey = "roadways-language";
const defaultLanguage = languages[0].code;

function getLanguage(code) {
  return languages.find((language) => language.code === code) ?? languages[0];
}

function formatTime(seconds) {
  const safeSeconds = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

export default function Home() {
  const backgroundVideoRefs = useRef([]);
  const activeBackgroundIndex = useRef(0);
  const backgroundSwitching = useRef(false);
  const youtubeHostRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [track, setTrack] = useState({ title: "Loading playlist…", artist: "YouTube Music" });
  const [playerReady, setPlayerReady] = useState(false);
  const [changingTrack, setChangingTrack] = useState(false);
  const [clock, setClock] = useState("");
  const [online, setOnline] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const [activeBackground, setActiveBackground] = useState(0);
  const [language, setLanguage] = useState(defaultLanguage);
  const [languageResolved, setLanguageResolved] = useState(false);
  const languageRef = useRef(defaultLanguage);
  const embedFailures = useRef(0);
  const currentVideoId = useRef("");

  useEffect(() => {
    const updateClock = () => setClock(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    updateClock();
    const clockTimer = window.setInterval(updateClock, 1000);
    const visitorKey = "roadways-visitor-id";
    let visitorId = window.localStorage.getItem(visitorKey);
    if (!visitorId) {
      visitorId = window.crypto.randomUUID();
      window.localStorage.setItem(visitorKey, visitorId);
    }

    const updatePresence = async () => {
      try {
        const response = await fetch(`/api/presence?visitorId=${encodeURIComponent(visitorId)}`, { cache: "no-store" });
        if (!response.ok) return;
        const { activeVisitors } = await response.json();
        setOnline(activeVisitors);
      } catch {
        // Keep the last known active count if the network is temporarily unavailable.
      }
    };

    updatePresence();
    const onlineTimer = window.setInterval(updatePresence, 20000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") updatePresence();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(clockTimer);
      window.clearInterval(onlineTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  // Resolve the saved language before the player is built, so a returning
  // listener never hears the default playlist start and then get swapped out.
  useEffect(() => {
    const savedCode = window.localStorage.getItem(languageKey);
    if (savedCode && getLanguage(savedCode).playlistId && savedCode !== languageRef.current) {
      languageRef.current = savedCode;
      setLanguage(savedCode);
    }
    setLanguageResolved(true);
  }, []);

  useEffect(() => {
    if (!languageResolved) return;

    function updateTrackDetails(player = youtubePlayerRef.current) {
      if (!player?.getVideoData) return;
      const videoData = player.getVideoData();
      setTrack({ title: videoData.title || "Roadways Radio", artist: videoData.author || "YouTube Music" });
      setDuration(player.getDuration?.() || 0);
    }

    function createPlayer() {
      if (youtubePlayerRef.current || !window.YT?.Player || !youtubeHostRef.current) return;
      youtubePlayerRef.current = new window.YT.Player(youtubeHostRef.current, {
        height: "200",
        width: "200",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          list: getLanguage(languageRef.current).playlistId,
          listType: "playlist",
          loop: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            youtubePlayerRef.current = event.target;
            setPlayerReady(true);
            updateTrackDetails(event.target);
          },
          onStateChange: (event) => {
            setPlaying(event.data === window.YT.PlayerState.PLAYING);
            if (event.data === window.YT.PlayerState.BUFFERING) setChangingTrack(true);
            if (event.data === window.YT.PlayerState.PLAYING || event.data === window.YT.PlayerState.CUED) {
              embedFailures.current = 0;
              setAudioError(false);
              setChangingTrack(false);
              updateTrackDetails();
            }
          },
          // Curated playlists can contain videos that block third-party embedding.
          // Skip past those rather than dead-ending, but give up if a whole run
          // of tracks fails so we never spin through the playlist forever.
          onError: () => {
            const player = youtubePlayerRef.current;
            embedFailures.current += 1;
            if (embedFailures.current > 5 || typeof player?.nextVideo !== "function") {
              setAudioError(true);
              setChangingTrack(false);
              return;
            }
            setChangingTrack(true);
            player.nextVideo();
          },
        },
      });
    }

    if (window.YT?.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = createPlayer;
      const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existingScript) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
    }

    const progressTimer = window.setInterval(() => {
      const player = youtubePlayerRef.current;
      if (typeof player?.getCurrentTime !== "function") return;
      setCurrentTime(player.getCurrentTime() || 0);
      setDuration(player.getDuration?.() || 0);

      // getVideoData() is still the previous track when the CUED/PLAYING event
      // fires, so trust a changed video id here rather than the event timing.
      const videoId = player.getVideoData?.().video_id;
      if (videoId && videoId !== currentVideoId.current) {
        currentVideoId.current = videoId;
        updateTrackDetails(player);
      }
    }, 700);

    return () => window.clearInterval(progressTimer);
  }, [languageResolved]);

  function changeLanguage(code) {
    const nextLanguage = getLanguage(code);
    if (code === language || !nextLanguage.playlistId) return;

    languageRef.current = code;
    setLanguage(code);
    window.localStorage.setItem(languageKey, code);

    const player = youtubePlayerRef.current;
    if (!playerReady || typeof player?.loadPlaylist !== "function") return;

    embedFailures.current = 0;
    setAudioError(false);
    setChangingTrack(true);
    setCurrentTime(0);
    setDuration(0);
    setTrack({ title: "Loading playlist…", artist: nextLanguage.label });

    const playlistOptions = { list: nextLanguage.playlistId, listType: "playlist", index: 0 };
    // Only take over the speakers if audio was already running; otherwise queue
    // the playlist so switching language never starts unrequested sound.
    if (playing) player.loadPlaylist(playlistOptions);
    else player.cuePlaylist(playlistOptions);
  }

  function togglePlayback() {
    const player = youtubePlayerRef.current;
    if (!playerReady) return;
    if (playing && typeof player.pauseVideo === "function") player.pauseVideo();
    if (!playing && typeof player.playVideo === "function") player.playVideo();
  }

  function seek(event) {
    const nextTime = Number(event.target.value);
    setCurrentTime(nextTime);
    if (typeof youtubePlayerRef.current?.seekTo === "function") youtubePlayerRef.current.seekTo(nextTime, true);
  }

  function nextTrack() {
    if (typeof youtubePlayerRef.current?.nextVideo !== "function") return;
    setChangingTrack(true);
    youtubePlayerRef.current.nextVideo();
  }

  function previousTrack() {
    if (typeof youtubePlayerRef.current?.previousVideo !== "function") return;
    setChangingTrack(true);
    youtubePlayerRef.current.previousVideo();
  }

  function prepareBackgroundLoop(event) {
    const currentVideo = event.currentTarget;
    const currentIndex = activeBackgroundIndex.current;
    const nextIndex = currentIndex === 0 ? 1 : 0;
    const nextVideo = backgroundVideoRefs.current[nextIndex];

    if (
      backgroundSwitching.current ||
      currentVideo !== backgroundVideoRefs.current[currentIndex] ||
      !nextVideo ||
      !Number.isFinite(currentVideo.duration) ||
      currentVideo.currentTime < currentVideo.duration - 0.35
    ) return;

    backgroundSwitching.current = true;
    nextVideo.currentTime = 0;
    nextVideo.play().then(() => {
      activeBackgroundIndex.current = nextIndex;
      setActiveBackground(nextIndex);
      window.setTimeout(() => {
        currentVideo.pause();
        currentVideo.currentTime = 0;
        backgroundSwitching.current = false;
      }, 450);
    }).catch(() => {
      currentVideo.currentTime = 0;
      currentVideo.play().catch(() => {});
      backgroundSwitching.current = false;
    });
  }

  function restartBackground(event) {
    if (event.currentTarget !== backgroundVideoRefs.current[activeBackgroundIndex.current]) return;
    event.currentTarget.currentTime = 0;
    event.currentTarget.play().catch(() => {});
  }

  return (
    <main className="experience">
      <div className="scene" aria-hidden="true">
        <video ref={(element) => { backgroundVideoRefs.current[0] = element; }} className={activeBackground === 0 ? "is-active" : ""} autoPlay muted playsInline preload="auto" onTimeUpdate={prepareBackgroundLoop} onEnded={restartBackground} poster="/assets/roadways-bus.png">
          <source src="/assets/roadways-journey.mp4" type="video/mp4" />
        </video>
        <video ref={(element) => { backgroundVideoRefs.current[1] = element; }} className={activeBackground === 1 ? "is-active" : ""} muted playsInline preload="auto" onTimeUpdate={prepareBackgroundLoop} onEnded={restartBackground} poster="/assets/roadways-bus.png">
          <source src="/assets/roadways-journey.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="shade" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <header className="topbar">
        <div className="clock-block">{clock}</div>
        <div className="live-status"><span className="pulse" /><span>{online}</span><span className="online-label">Roadways Yatri</span></div>
      </header>

      <div className="language-picker" role="group" aria-label="Song language">
        {languages.map((item) => (
          <button
            key={item.code}
            className={`language-chip ${item.code === language ? "is-active" : ""}`}
            onClick={() => changeLanguage(item.code)}
            disabled={!item.playlistId}
            title={item.playlistId ? undefined : "Playlist not configured yet"}
            aria-pressed={item.code === language}
          >
            {item.label}
          </button>
        ))}
      </div>

      <nav className="platforms" aria-label="Music platforms">
        <a href="https://open.spotify.com/" target="_blank" rel="noreferrer"><span className="spotify-icon">●</span><span>Spotify</span><span className="arrow">↗</span></a>
        <a href={`https://www.youtube.com/playlist?list=${getLanguage(language).playlistId}`} target="_blank" rel="noreferrer"><span className="yt-icon">▶</span><span>YT Music</span><span className="arrow">↗</span></a>
      </nav>

      <section className="hero">
        <h1>रोडवेज़ <span>सफ़र</span></h1>
        <p className="eyebrow">उत्तर प्रदेश परिवहन · रात का सफ़र</p>
        <p className="tagline">हर मंज़िल तक, हर सफ़र में साथ।</p>
      </section>

      <div className="youtube-player" ref={youtubeHostRef} aria-hidden="true" />

      <section className="now-playing" aria-label="Music player">
        <div className={`album-art ${playing ? "is-playing" : ""}`}><span>रात का सफ़र</span></div>
        <div className="track-info">
          <p className="now-label">ROADWAYS RADIO</p>
          <h2>{track.title}</h2>
          <p>{audioError ? "This video cannot be played here" : changingTrack ? "Loading next track…" : playerReady ? track.artist : "Loading YouTube playlist…"}</p>
          <div className="seek-row">
            <span>{formatTime(currentTime)}</span>
            <input type="range" min="0" max={duration || 1} value={Math.min(currentTime, duration || 1)} onChange={seek} aria-label="Track progress" style={{ "--progress": `${duration ? Math.min((currentTime / duration) * 100, 100) : 0}%` }} />
            <span>{formatTime(duration)}</span>
          </div>
        </div>
        <div className="player-controls">
          <button className="control small" onClick={previousTrack} disabled={!playerReady || changingTrack} aria-label="Previous track">|◀</button>
          <button className="control play" onClick={togglePlayback} disabled={!playerReady} aria-label={playing ? "Pause audio" : "Play audio"}>{playing ? "Ⅱ" : "▶"}</button>
          <button className="control small" onClick={nextTrack} disabled={!playerReady || changingTrack} aria-label="Next track">▶|</button>
        </div>
        <button className="volume" onClick={() => {
          const player = youtubePlayerRef.current;
          if (!playerReady) return;
          if (muted && typeof player.unMute === "function") player.unMute();
          if (!muted && typeof player.mute === "function") player.mute();
          setMuted((value) => !value);
        }} disabled={!playerReady} aria-label={muted ? "Unmute audio" : "Mute audio"}>{muted ? "×" : "⌁"}</button>
      </section>
    </main>
  );
}
