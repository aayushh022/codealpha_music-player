
const songs = [
  { title: 'Baba Ji',        artist: 'Vishu Puthi',  path: 'songs/song1.mp3',  cover: 'images/cover1.jpg',  color1: '#7c6fff', color2: '#c084fc', waveStyle: 'smooth' },
  { title: 'Bairan',         artist: 'Banjaare',      path: 'songs/song2.mp3',  cover: 'images/cover2.jpg',  color1: '#f97316', color2: '#fbbf24', waveStyle: 'peak'   },
  { title: 'Cheap Thrills',  artist: 'Sia',           path: 'songs/song3.mp3',  cover: 'images/cover3.jpg',  color1: '#22d3ee', color2: '#6366f1', waveStyle: 'rough'  },
  { title: 'Die for You',    artist: 'The Weeknd',    path: 'songs/song4.mp3',  cover: 'images/cover4.jpg',  color1: '#f43f5e', color2: '#fb7185', waveStyle: 'peak'   },
  { title: 'Let Me Love You',artist: 'DJ Snake',      path: 'songs/song5.mp3',  cover: 'images/cover5.jpg',  color1: '#34d399', color2: '#a7f3d0', waveStyle: 'smooth' },
  { title: 'Rasputin',       artist: 'Boney M',       path: 'songs/song6.mp3',  cover: 'images/cover6.jpg',  color1: '#fbbf24', color2: '#f97316', waveStyle: 'rough'  },
  { title: 'Sheesha',        artist: 'Mitta Ror',     path: 'songs/song7.mp3',  cover: 'images/cover7.jpg',  color1: '#a78bfa', color2: '#818cf8', waveStyle: 'smooth' },
  { title: 'Sideways',       artist: 'Zayn',          path: 'songs/song8.mp3',  cover: 'images/cover8.jpg',  color1: '#38bdf8', color2: '#6366f1', waveStyle: 'peak'   },
  { title: 'Starboy',        artist: 'The Weeknd',    path: 'songs/song9.mp3',  cover: 'images/cover9.jpg',  color1: '#facc15', color2: '#f97316', waveStyle: 'rough'  },
  { title: 'Tere Liye',      artist: 'Atif Aslam',   path: 'songs/song10.mp3', cover: 'images/cover10.jpg', color1: '#f472b6', color2: '#c084fc', waveStyle: 'smooth' },
  
];

/* ─────────────────────────────
   State
───────────────────────────── */
let current   = 0;
let isPlaying = false;
let shuffleOn = false;
let repeatOn  = false;
let liked     = [];
let recentPlayed = [];
let eqTick    = null;
let waveData  = [];

/* ─────────────────────────────
   Audio Element (real playback)
───────────────────────────── */
const audio = document.getElementById('audio');

/* ─────────────────────────────
   Waveform Data Generator
───────────────────────────── */
function generateWave(style) {
  const bars = 80, data = [];
  for (let i = 0; i < bars; i++) {
    let v;
    if (style === 'smooth')     v = 0.3 + 0.6 * Math.abs(Math.sin(i * 0.18 + Math.random() * 0.4));
    else if (style === 'peak')  v = 0.15 + Math.random() * 0.85;
    else { v = 0.2 + Math.random() * 0.8; if (i % 7 === 0) v = Math.min(1, v + 0.3); }
    data.push(v);
  }
  return data;
}

/* ─────────────────────────────
   Canvas: Album Art
   Uses real cover image; falls back to gradient + initial
───────────────────────────── */
function drawCover(song) {
  const canvas = document.getElementById('coverCanvas');
  const ctx    = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  };
  img.onerror = () => {
    // Fallback: gradient + initial letter
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, song.color1 + 'cc');
    bg.addColorStop(1, song.color2 + '99');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.15;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 38px Syne, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(song.title.charAt(0), w / 2, h / 2);
  };
  img.src = song.cover;
}

/* ─────────────────────────────
   Canvas: Waveform
───────────────────────────── */
function drawWave() {
  const canvas = document.getElementById('waveCanvas');
  const ctx    = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const song = songs[current];
  const prog = audio.duration ? audio.currentTime / audio.duration : 0;
  const bars = waveData.length;
  const barW = Math.max(2, Math.floor((w - bars * 2) / bars));

  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < bars; i++) {
    const x    = i * (barW + 2);
    const barH = Math.max(4, waveData[i] * (h - 4));
    const y    = (h - barH) / 2;
    ctx.fillStyle = (i / bars < prog) ? song.color1 : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, barW, barH, 2);
    else ctx.rect(x, y, barW, barH);
    ctx.fill();
  }
}

/* ─────────────────────────────
   Orb Colors
───────────────────────────── */
function setOrbs(song) {
  document.getElementById('orb1').style.background = song.color1;
  document.getElementById('orb2').style.background = song.color2;
}

/* ─────────────────────────────
   Time Formatter
───────────────────────────── */
function fmt(s) {
  if (isNaN(s)) return '0:00';
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
}

/* ─────────────────────────────
   Playlist Sidebar
───────────────────────────── */
function renderPlaylist() {
  const pl = document.getElementById('playlist');
  pl.innerHTML = songs.map((s, i) => `
    <div class="ap-track${i === current ? ' active' : ''}" data-idx="${i}">
      <div class="ap-track-num">${i === current && isPlaying ? '▶' : i + 1}</div>
      <div class="ap-track-swatch">
   <img src="${s.cover}" alt="${s.title}">
</div>
      <div class="ap-track-info">
        <div class="ap-track-name">${s.title}</div>
        <div class="ap-track-artist">${s.artist}</div>
      </div>
    </div>
  `).join('');
  pl.querySelectorAll('.ap-track').forEach(el => {
    el.addEventListener('click', () => loadSong(+el.dataset.idx, true));
  });
}

/* ─────────────────────────────
   EQ Bars
───────────────────────────── */
function renderEQ() {
  const area = document.getElementById('eqArea');
  const c    = songs[current].color1;
  area.innerHTML = Array.from({ length: 24 }, (_, i) =>
    `<div class="ap-eq-bar" id="eq${i}" style="background:${c}55"></div>`
  ).join('');
}

function animateEQ(playing) {
  clearInterval(eqTick);
  if (!playing) {
    document.querySelectorAll('.ap-eq-bar').forEach(b => (b.style.height = '4px'));
    return;
  }
  eqTick = setInterval(() => {
    document.querySelectorAll('.ap-eq-bar').forEach(b => {
      b.style.height = (6 + Math.random() * 36) + 'px';
    });
  }, 120);
}

/* ─────────────────────────────
   Load Song
───────────────────────────── */
function loadSong(idx, autoPlay) {
  current = idx;
  // Add to recently played

if(!recentPlayed.includes(idx)){

  recentPlayed.unshift(idx);

}

// Keep only latest 6 songs

if(recentPlayed.length > 6){

  recentPlayed.pop();

}
  const song = songs[current];

  // Real audio
  audio.src = song.path;

  // UI updates
  document.getElementById('songTitle').textContent   = song.title;
  document.getElementById('songArtist').textContent  = song.artist;
  document.getElementById('songGenre').textContent   = song.genre || '';
  document.getElementById('timeCurrent').textContent = '0:00';
  document.getElementById('timeDuration').textContent = '0:00';

  waveData = generateWave(song.waveStyle);
  drawCover(song);
  drawWave();
  setOrbs(song);
  renderEQ();

  const isLiked = liked.includes(current);
  document.getElementById('btnLike').className    = 'ap-pill-btn' + (isLiked ? ' liked' : '');
  document.getElementById('likeText').textContent = isLiked ? 'Liked' : 'Like';

  renderPlaylist();

  if (autoPlay) {
    audio.play();
    isPlaying = true;
  }

  animateEQ(isPlaying);
  const cv = document.getElementById('coverCanvas');
  isPlaying ? cv.classList.add('spinning') : cv.classList.remove('spinning');
  document.getElementById('playIcon').className =
    isPlaying ? 'ti ti-player-pause-filled' : 'ti ti-player-play-filled';
}

/* ─────────────────────────────
   Audio Events (real playback)
───────────────────────────── */

// Sync waveform + time display as audio plays
audio.addEventListener('timeupdate', () => {
  document.getElementById('timeCurrent').textContent = fmt(audio.currentTime);
  document.getElementById('timeDuration').textContent = fmt(audio.duration);
  drawWave();
});

// Auto-next when song ends
audio.addEventListener('ended', () => {
  if (repeatOn) {
    audio.currentTime = 0;
    audio.play();
  } else if (shuffleOn) {
    loadSong(Math.floor(Math.random() * songs.length), true);
  } else {
    loadSong((current + 1) % songs.length, true);
  }
});

/* ─────────────────────────────
   Button Events
───────────────────────────── */

// Play / Pause
document.getElementById('btnPlay').addEventListener('click', () => {
  isPlaying = !isPlaying;
  if (isPlaying) audio.play(); else audio.pause();
  document.getElementById('playIcon').textContent =
    isPlaying ? '❚❚' : '▶';
  animateEQ(isPlaying);
  const cv = document.getElementById('coverCanvas');
  isPlaying ? cv.classList.add('spinning') : cv.classList.remove('spinning');
  renderPlaylist();
});

// Next
document.getElementById('btnNext').addEventListener('click', () => {
  const next = shuffleOn
    ? Math.floor(Math.random() * songs.length)
    : (current + 1) % songs.length;
  loadSong(next, isPlaying);
});

// Previous — restart if >5s in, else go back
document.getElementById('btnPrev').addEventListener('click', () => {
  if (audio.currentTime > 5) {
    audio.currentTime = 0;
    return;
  }
  loadSong((current - 1 + songs.length) % songs.length, isPlaying);
});

// Shuffle
document.getElementById('btnShuffle').addEventListener('click', function () {
  shuffleOn = !shuffleOn;
  this.classList.toggle('active', shuffleOn);
});

// Repeat
document.getElementById('btnRepeat').addEventListener('click', function () {
  repeatOn = !repeatOn;
  this.classList.toggle('active', repeatOn);
});

// Like
document.getElementById('btnLike').addEventListener('click', () => {
  if (liked.includes(current)) liked = liked.filter(x => x !== current);
  else liked.push(current);
  const isLiked = liked.includes(current);
  document.getElementById('btnLike').className    = 'ap-pill-btn' + (isLiked ? ' liked' : '');
  document.getElementById('likeText').textContent = isLiked ? 'Liked' : 'Like';
});

// Volume slider
document.getElementById('volSlider').addEventListener('input', function () {
  audio.volume = this.value / 100;
});

// Waveform click to seek
document.getElementById('waveCanvas').addEventListener('click', function (e) {
  if (!audio.duration) return;
  const rect = this.getBoundingClientRect();
  audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
  drawWave();
});

// Redraw on resize
window.addEventListener('resize', () => {
  const c = document.getElementById('waveCanvas');
  c.width = c.offsetWidth;
  drawWave();
});

/* ─────────────────────────────
   Init
───────────────────────────── */
loadSong(0, false);

setTimeout(() => {
  const c = document.getElementById('waveCanvas');
  c.width = c.offsetWidth;
  drawWave();
}, 50);
/* =========================
   Category Song Display
========================= */

function showCategory(type){

  const songList = document.getElementById('songList');

  let filteredSongs = [];

  /* Recently Played */

  if(type === 'recent'){

    filteredSongs = recentPlayed.map(index => songs[index]);;


  }

  /* Liked Songs */

  else if(type === 'liked'){

    filteredSongs = liked.map(index => songs[index]);;

  }

  /* Playlist */

  else if(type === 'playlist'){

    filteredSongs = [

      songs[7],
      songs[8],
      songs[9]

    ];

  }

  /* Display Songs */

  songList.innerHTML = filteredSongs.map(song => `

    <div class="ap-song-item"
         onclick="playSelectedSong('${song.title}')">

      <img src="${song.cover}" alt="">

      <div>

        <p>${song.title}</p>

        <span>${song.artist}</span>

      </div>

    </div>

  `).join('');

}

/* =========================
   Play Selected Song
========================= */

function playSelectedSong(title){

  const idx = songs.findIndex(song => song.title === title);

  if(idx !== -1){

    loadSong(idx,true);

  }

}