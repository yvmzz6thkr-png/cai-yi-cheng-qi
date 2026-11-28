(() => {
  'use strict';
  const tracks = [
    {id:'jadeite',name:'明月照翠珑',artist:'HOYO-MiX · The Jadeite Reflection',region:'首页',page:'index',file:'jadeite-reflection',song:'2140118320'},
    {id:'huayue',name:'花月调（器乐）',artist:'洪尘',region:'小谱',page:'icon-study',file:'huayue-instrumental',song:'1297341542'},
    {id:'yuexia',name:'月下邀（古筝纯音乐）',artist:'李颜超',region:'探索',page:'map',file:'yuexiayao',song:'2000506032'},
    {id:'zheye',name:'折叶笼花',artist:'小里多',region:'创作',page:'create',file:'zheyelonghua',song:'1416202512'}
  ];
  const read = (store, key, fallback) => { try { return store.getItem(key) ?? fallback; } catch { return fallback; } };
  const write = (store, key, value) => { try { store.setItem(key, String(value)); } catch {} };
  const page = location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/, '') || 'index';
  const regional = tracks.find(t => t.page === page) || tracks[0];
  let mode = read(localStorage,'atlas-music-mode','region') === 'manual' ? 'manual' : 'region';
  let selected = tracks.find(t => t.id === read(localStorage,'atlas-music-track','')) || regional;
  let volume = Number(read(localStorage,'atlas-music-volume','.35'));
  volume = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : .35;
  let wanted = false, awaitingGesture = false, active = null, localTrack = null, revision = 0, loadingTimer;
  const players = new Set(), fades = new WeakMap();
  const current = () => mode === 'region' ? regional : selected;
  const button = document.getElementById('ambienceToggle') || document.createElement('button');
  button.id = 'ambienceToggle'; button.type = 'button'; button.className = 'ambience-toggle';
  button.setAttribute('aria-expanded','false'); button.setAttribute('aria-controls','musicPanel'); button.setAttribute('aria-label','打开背景音乐设置');
  button.innerHTML = '<i aria-hidden="true"><b></b><b></b><b></b></i><span>听山河</span>';
  (document.querySelector('.canvas-tools') || document.body).append(button);
  const panel = document.createElement('section');
  panel.id = 'musicPanel'; panel.className = 'music-panel'; panel.hidden = true; panel.setAttribute('aria-labelledby','musicHeading');
  panel.innerHTML = `<header><div><small>山河有声</small><h2 id="musicHeading">听山河</h2></div><button type="button" id="musicClose" aria-label="关闭音乐设置">×</button></header>
    <label class="music-label" for="musicMode">播放方式</label><select id="musicMode"><option value="region">随区域切换</option><option value="manual">固定我的选曲</option></select>
    <p class="music-region"></p><div class="music-tracks" role="group" aria-label="选择背景音乐"></div>
    <div class="music-now"><span>当前曲目</span><strong id="musicCurrent"></strong><small id="musicArtist"></small></div>
    <div class="music-controls"><button type="button" id="musicPlay">播放音乐</button><a id="musicSource" target="_blank" rel="noopener noreferrer">网易云原曲 ↗</a></div>
    <label class="music-volume" for="musicVolume"><span>音量</span><input id="musicVolume" type="range" min="0" max="100" step="1"><output for="musicVolume" id="musicVolumeValue"></output></label>
    <label class="music-upload" for="musicFile">＋ 选择本地音乐<input id="musicFile" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac"></label>
    <p class="music-note">默认随页面切换配乐；手动选曲后跨页面保持，切回“随区域切换”即可恢复。可随时暂停，首次播放可能需要点击页面。本地文件仅在本页播放，不会上传。</p><p id="musicStatus" role="status" aria-live="polite"></p>`;
  document.body.append(panel);
  const $ = id => panel.querySelector('#' + id);
  const status = text => { $('musicStatus').textContent = text; };
  tracks.forEach(track => {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'music-track'; row.dataset.track = track.id;
    row.innerHTML = `<span><strong>${track.name}</strong><small>${track.artist}</small></span><em>${track.region}</em>`;
    row.addEventListener('click', () => { mode = 'manual'; selected = track; save(); update(); play(); });
    panel.querySelector('.music-tracks').append(row);
  });
  function save() {
    write(localStorage,'atlas-music-mode',selected.id === 'local' && mode === 'manual' ? 'region' : mode);
    if (selected.id !== 'local') write(localStorage,'atlas-music-track',selected.id);
    write(localStorage,'atlas-music-volume',volume);
  }
  function update() {
    const track = current(); $('musicMode').value = mode;
    panel.querySelector('.music-region').textContent = mode === 'region' ? `当前区域：${regional.region} · 使用区域配乐` : '已固定选曲，进入其他区域也会保留。';
    if (track.id === 'local') panel.querySelector('.music-region').textContent = '本地自选 · 离开或刷新页面后恢复区域配乐';
    $('musicCurrent').textContent = track.name; $('musicArtist').textContent = track.artist;
    $('musicSource').hidden = !track.song;
    if (track.song) $('musicSource').href = 'https://music.163.com/song?id=' + track.song; else $('musicSource').removeAttribute('href');
    const percent = Math.round(volume * 100);
    $('musicVolume').value = percent; $('musicVolumeValue').textContent = percent + '%'; $('musicVolume').setAttribute('aria-valuetext',percent + '%');
    $('musicPlay').textContent = wanted ? '暂停音乐' : '播放音乐'; $('musicPlay').setAttribute('aria-pressed',String(wanted));
    const playing = button.dataset.playing === 'true';
    button.title = playing ? '音乐播放中 · 点击选曲或暂停' : '音乐未播放 · 点击选曲或开启';
    button.setAttribute('aria-label', '听山河，' + button.title);
    panel.querySelectorAll('[data-track]').forEach(el => el.setAttribute('aria-pressed',String(el.dataset.track === track.id)));
  }
  function release(audio) { clearInterval(fades.get(audio)); audio.pause(); audio.removeAttribute('src'); audio.load(); players.delete(audio); }
  function fade(audio, target, done) {
    clearInterval(fades.get(audio)); const from = audio.volume, began = performance.now();
    const timer = setInterval(() => {
      const fraction = Math.min(1,(performance.now() - began) / 550);
      audio.volume = Math.max(0, Math.min(1,from + (target - from) * fraction));
      if (fraction === 1) { clearInterval(timer); done?.(); }
    },30); fades.set(audio,timer);
  }
  function stopPlayers() {
    clearTimeout(loadingTimer); revision++; for (const audio of players) release(audio);
    active = null; button.dataset.playing = 'false'; button.removeAttribute('aria-busy'); update();
  }
  async function play(automatic = false) {
    if (document.hidden) return;
    awaitingGesture = false;
    if (!automatic) write(localStorage,'atlas-music-enabled',true);
    const track = current(); wanted = true; write(sessionStorage,'material-atlas-sound-enabled',true); update();
    if (active?.dataset.track === track.id && !active.paused) return;
    const token = ++revision; clearTimeout(loadingTimer);
    for (const old of players) { if (old === active && !old.paused) fade(old,0,() => release(old)); else release(old); }
    const audio = new Audio(track.url || `audio/${track.file}.mp3`);
    active = audio; players.add(audio); audio.dataset.track = track.id; audio.loop = true; audio.volume = volume;
    button.dataset.playing = 'false'; button.setAttribute('aria-busy','true'); status('正在载入音乐…');
    function fail(message) {
      if (token !== revision) return;
      stopPlayers(); wanted = false; write(sessionStorage,'material-atlas-sound-enabled',false); update(); status(message);
    }
    audio.addEventListener('error',() => fail('暂时无法播放这首音乐，请重试或选择其他曲目。'),{once:true});
    audio.addEventListener('loadedmetadata',() => {
      const resume = Number(read(sessionStorage,'atlas-music-position-' + track.id,'0'));
      if (track.id !== 'local' && Number.isFinite(resume) && resume > 0 && resume < audio.duration) audio.currentTime = resume;
    },{once:true});
    loadingTimer = setTimeout(() => fail('音乐载入超时，请重试或选择本地音乐。'),18000);
    try {
      await audio.play();
      if (token !== revision || !wanted || document.hidden) { release(audio); return; }
      clearTimeout(loadingTimer); button.removeAttribute('aria-busy'); button.dataset.playing = 'true'; update();
      audio.volume = 0; fade(audio,volume); status(volume === 0 ? '正在播放 · 当前音量为零' : '正在播放 · 单曲循环');
    } catch (error) {
      if (error.name === 'AbortError' && token !== revision) return;
      if (error.name === 'NotAllowedError' && token === revision) {
        stopPlayers(); awaitingGesture = true; update(); status('音乐已开启，点击页面后响起。'); return;
      }
      fail(error.name === 'NotAllowedError' ? '浏览器需要你点击“播放音乐”后继续。' : '暂时无法播放这首音乐，请重试或选择其他曲目。');
    }
  }
  function rememberPosition() { if (active && active.dataset.track !== 'local') write(sessionStorage,'atlas-music-position-' + active.dataset.track,active.currentTime); }
  function pause() { wanted = false; awaitingGesture = false; write(localStorage,'atlas-music-enabled',false); write(sessionStorage,'material-atlas-sound-enabled',false); rememberPosition(); stopPlayers(); update(); status('已关闭音乐'); }
  function position() {
    if (panel.hidden) return;
    const rect = button.getBoundingClientRect(), width = Math.min(342,innerWidth - 24), above = rect.top > innerHeight / 2;
    panel.style.width = width + 'px'; panel.style.left = Math.max(12,Math.min(innerWidth - width - 12,rect.left)) + 'px';
    panel.style.top = above ? 'auto' : Math.min(rect.bottom + 10,innerHeight - 120) + 'px';
    panel.style.bottom = above ? Math.max(12,innerHeight - rect.top + 10) + 'px' : 'auto';
    panel.style.maxHeight = Math.max(100,above ? rect.top - 24 : innerHeight - rect.bottom - 24) + 'px';
  }
  function close(focus = true) { panel.hidden = true; button.setAttribute('aria-expanded','false'); if (focus) button.focus({preventScroll:true}); }
  button.addEventListener('click',() => { if (awaitingGesture) play(); if (!panel.hidden) close(); else { panel.hidden = false; button.setAttribute('aria-expanded','true'); position(); $('musicMode').focus({preventScroll:true}); } });
  $('musicClose').addEventListener('click',() => close()); window.addEventListener('resize',position);
  document.addEventListener('keydown',event => { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); event.stopImmediatePropagation(); close(); } },true);
  document.addEventListener('pointerdown',event => { if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) close(false); });
  $('musicPlay').addEventListener('click',() => wanted ? pause() : play());
  $('musicMode').addEventListener('change',() => { rememberPosition(); mode = $('musicMode').value; save(); update(); if (wanted) play(); });
  $('musicVolume').addEventListener('input',() => {
    volume = Number($('musicVolume').value) / 100; save(); update();
    if (active && wanted) { clearInterval(fades.get(active)); active.volume = volume; status(volume === 0 ? '正在播放 · 当前音量为零' : '正在播放 · 单曲循环'); }
  });
  $('musicFile').addEventListener('change',() => {
    const file = $('musicFile').files[0]; if (!file) return;
    if ((!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|flac)$/i.test(file.name)) || file.size > 50 * 1024 * 1024) { status('请选择不超过 50 MB 的音频文件。'); $('musicFile').value = ''; return; }
    stopPlayers(); if (localTrack) URL.revokeObjectURL(localTrack.url);
    localTrack = {id:'local',name:file.name.replace(/\.[^.]+$/,''),artist:'本地音乐 · 仅本页播放',url:URL.createObjectURL(file)};
    selected = localTrack; mode = 'manual'; save(); update(); play(); $('musicFile').value = '';
  });
  // Every page resumes its region or the visitor's fixed track; explicit off wins.
  const restore = event => {
    if (event.type === 'keydown' && (event.repeat || ['Shift','Control','Alt','Meta','Escape'].includes(event.key))) return;
    if (panel.contains(event.target) || button.contains(event.target)) return;
    if (read(localStorage,'atlas-music-enabled','') !== 'false' && (wanted || read(sessionStorage,'material-atlas-sound-enabled','false') === 'true')) play(true);
  };
  document.addEventListener('pointerdown',restore);
  document.addEventListener('keydown',restore);
  document.addEventListener('visibilitychange',() => { if (document.hidden) { rememberPosition(); stopPlayers(); } else if (wanted) play(true); });
  window.addEventListener('pagehide',() => { rememberPosition(); stopPlayers(); });
  update();
  if (read(localStorage,'atlas-music-enabled','') !== 'false') {
    wanted = true; update(); play(true);
  }
})();
