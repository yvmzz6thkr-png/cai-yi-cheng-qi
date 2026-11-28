(() => {
  "use strict";

  const DATA = window.MATERIAL_DATA;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const mapBox = { x: 155, y: 84, width: 1265, height: 745 };
  const geoBounds = { minLon: 73, maxLon: 136, minLat: 17, maxLat: 54.5 };

  const els = {
    svg: document.getElementById("atlasMap"),
    mapLayer: document.getElementById("mapLayer"),
    densityLayer: document.getElementById("densityLayer"),
    relationLayer: document.getElementById("relationLayer"),
    projectLayer: document.getElementById("projectLayer"),
    flowerLayer: document.getElementById("flowerLayer"),
    annotationLayer: document.getElementById("annotationLayer"),
    materialFilters: document.getElementById("materialFilters"),
    techniqueFilters: document.getElementById("techniqueFilters"),
    useFilters: document.getElementById("useFilters"),
    eraSlider: document.getElementById("eraSlider"),
    eraTicks: document.getElementById("eraTicks"),
    eraCurrent: document.getElementById("eraCurrent"),
    timelinePlay: document.getElementById("timelinePlay"),
    timelineBars: document.getElementById("timelineBars"),
    timelineNarrative: document.getElementById("timelineNarrative"),
    filterPanel: document.getElementById("filterPanel"),
    searchForm: document.getElementById("atlasSearch"),
    searchInput: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    searchResults: document.getElementById("searchResults"),
    activeStory: document.getElementById("activeStory"),
    activeHint: document.getElementById("activeHint"),
    visibleCount: document.getElementById("visibleCount"),
    tooltip: document.getElementById("tooltip"),
    detailSheet: document.getElementById("detailSheet"),
    sheetEmpty: document.getElementById("sheetEmpty"),
    sheetContent: document.getElementById("sheetContent"),
    detailPlace: document.getElementById("detailPlace"),
    detailName: document.getElementById("detailName"),
    detailTags: document.getElementById("detailTags"),
    detailIntro: document.getElementById("detailIntro"),
    detailContext: document.getElementById("detailContext"),
    detailFlow: document.getElementById("detailFlow"),
    workFigure: document.getElementById("workFigure"),
    workImage: document.getElementById("workImage"),
    photoStatus: document.getElementById("photoStatus"),
    workBadge: document.getElementById("workBadge"),
    workTitle: document.getElementById("workTitle"),
    workRelation: document.getElementById("workRelation"),
    workCredit: document.getElementById("workCredit"),
    relatedWorksSection: document.getElementById("relatedWorksSection"),
    relatedWorks: document.getElementById("relatedWorks"),
    colorList: document.getElementById("colorList"),
    processList: document.getElementById("processList"),
    factGrid: document.getElementById("factGrid"),
    factSection: document.getElementById("factSection"),
    sourceLink: document.getElementById("sourceLink"),
    loadingVeil: document.getElementById("loadingVeil"),
    mapFrame: document.getElementById("mapFrame"),
    regionRanking: document.getElementById("regionRanking"),
    selectionChips: document.getElementById("selectionChips"),
    selectionCount: document.getElementById("selectionCount"),
    clearRegion: document.getElementById("clearRegion"),
    metricRegions: document.getElementById("metricRegions"),
    metricMaterials: document.getElementById("metricMaterials"),
    metricImages: document.getElementById("metricImages"),
    regionContent: document.getElementById("regionContent"),
    regionName: document.getElementById("regionName"),
    regionLead: document.getElementById("regionLead"),
    regionMaterials: document.getElementById("regionMaterials"),
    regionProjects: document.getElementById("regionProjects"),
    visitRegion: document.getElementById("visitRegion"),
    visitMaterial: document.getElementById("visitMaterial"),
    visitAll: document.getElementById("visitAll")
  };
  els.galleryFrame = document.getElementById("galleryFrame");
  els.galleryGrid = document.getElementById("galleryGrid");
  els.galleryScene = document.getElementById("galleryScene");
  els.galleryScatter = document.getElementById("galleryScatter");
  els.galleryTitle = document.getElementById("galleryTitle");
  els.galleryCount = document.getElementById("galleryCount");
  els.galleryMethod = document.getElementById("galleryMethod");
  els.spectrumScene = document.getElementById("spectrumScene");

  const state = {
    ...window.AtlasQuery.defaults(),
    material: null,
    technique: null,
    use: null,
    period: null,
    province: null,
    project: null,
    person: null,
    query: "",
    regionsExpanded: false,
    view: ["grid", "gallery", "spectrum", "people"].includes(new URLSearchParams(location.search).get("view"))
      ? (new URLSearchParams(location.search).get("view") === "gallery" ? "grid" : new URLSearchParams(location.search).get("view")) : "map",
    layers: { material: true, technique: true, use: true },
    zoom: 1,
    panX: 0,
    panY: 0,
    timelinePlaying: false,
    galleryLocked: false,
    galleryRotX: -3,
    galleryRotY: 0,
    galleryDepth: 0,
    gallerySpread: 1,
    galleryGathered: true,
    galleryMorph: 0,
    spectrumLinksVisible: true,
    spectrumMatchesOnly: false
  };

  const materialById = new Map(DATA.materials.map(d => [d.id, d]));
  const projectById = new Map(DATA.projects.map(d => [d.id, d]));
  const provinceFeatures = new Map();
  const provinceCenters = new Map();
  const projectPositions = new Map();
  const techniqueCategories = [...new Set(DATA.projects.map(d => d.techniqueCategory))];
  const useGroups = window.CraftAtlas.useGroups;

  let relationRecords = [];
  let provinceElements = new Map();
  let projectElements = new Map();
  let enrichment = { photos: [], photoLinkTypes: {}, materialColors: [], projectColors: [], stories: {} };
  let colorData = { materialPalettes: [], observedMaterialPalettes: [] };
  let dragStart = null;
  let timelineTimer = null;
  let spectrumAtlas = null;
  let peopleAtlas = null;
  let galleryAnimation = 0;
  let retiringFlower=null;
  let orbitSignature='';
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let galleryPointer = null, galleryFocusId = null, galleryPointerFrame = 0, galleryFlat = false;
  const panels = { filters: false, composition: innerWidth > 1000, detail: false, timeline: true };
  const panelElements = { filters: document.getElementById("filterRail"), composition: document.getElementById("compositionPanel"), detail: els.detailSheet, timeline: document.getElementById("eraRibbon") };
  const panelButtons = { filters: "toggleFilters", composition: "toggleComposition", detail: "toggleDetail", timeline: "toggleTimeline" };
  let savedPanels = null;

  function setPanel(name, visible) {
    panels[name] = visible;
    if(window.AtlasMotion)AtlasMotion.panel(panelElements[name],visible);else panelElements[name].hidden = !visible;
    document.getElementById(panelButtons[name]).setAttribute("aria-expanded", String(visible));
    document.body.classList.toggle(`${name}-open`, visible);
  }

  function setupPanels() {
    Object.keys(panels).forEach(name => {
      setPanel(name, panels[name]);
      document.getElementById(panelButtons[name]).addEventListener("click", () => {
        if (innerWidth <= 700 && !panels[name] && name !== "timeline") {
          ["filters", "composition", "detail"].filter(other => other !== name).forEach(other => setPanel(other, false));
        }
        setPanel(name, !panels[name]);
      });
    });
    document.querySelectorAll("[data-dismiss-panel]").forEach(button => button.addEventListener("click", () => {
      const name = button.dataset.dismissPanel;
      setPanel(name, false);
      document.getElementById(panelButtons[name]).focus();
    }));
    document.getElementById("toggleCanvas").addEventListener("click", event => {
      if (savedPanels) {
        Object.entries(savedPanels).forEach(([name, value]) => setPanel(name, value));
        savedPanels = null;
      } else {
        savedPanels = { ...panels };
        Object.keys(panels).forEach(name => setPanel(name, false));
      }
      document.body.classList.toggle("canvas-only", Boolean(savedPanels));
      event.currentTarget.setAttribute("aria-pressed", String(Boolean(savedPanels)));
      event.currentTarget.textContent = savedPanels ? "恢复面板" : "净览";
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || event.target.matches("input, textarea")) return;
      ["detail", "filters", "composition"].some(name => {
        if (!panels[name]) return false;
        setPanel(name, false);
        document.getElementById(panelButtons[name]).focus();
        return true;
      });
    });
  }

  function revealDetail() {
    if (innerWidth <= 700) ["filters", "composition"].forEach(name => setPanel(name, false));
    setPanel("detail", true);
  }

  function updateGalleryControls() {
    const spectrum = state.view === "spectrum";
    const motion = document.getElementById("galleryMotion");
    motion.textContent = spectrum ? (state.spectrumLinksVisible ? "隐藏色标" : "显示色标") : (state.galleryLocked ? "继续鼠标查看" : "锁定视角");
    if(!spectrum&&document.body.classList.contains('camera-hands-active'))motion.textContent='关闭手势';
    motion.setAttribute("aria-pressed", String(spectrum ? !state.spectrumLinksVisible : state.galleryLocked));
    document.getElementById("galleryReset").textContent = spectrum ? "全选作品" : "复位";
    els.galleryScatter.textContent = spectrum ? (state.spectrumMatchesOnly ? "显示全部" : "仅看匹配") : (state.galleryGathered ? "散开" : "聚拢");
    els.galleryScatter.setAttribute("aria-pressed", String(spectrum ? state.spectrumMatchesOnly : !state.galleryGathered));
    document.getElementById('galleryLayout').hidden = spectrum;
    els.spectrumScene.classList.toggle("guides-hidden", !state.spectrumLinksVisible);
    els.spectrumScene.classList.toggle("matches-only", state.spectrumMatchesOnly);
  }

  const sourcePhoto = photo => photo.sourcePhotoId ? enrichment.photos.find(item => item.id === photo.sourcePhotoId) || photo : photo;
  const photoUrl = photo => {
    const source = sourcePhoto(photo);
    return source.sourceUrl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source.commonsTitle.replaceAll(" ", "_"))}`;
  };

  const photoType = photo => enrichment.photoLinkTypes?.[photo.id] || enrichment.photoLinkTypes?.[photo.sourcePhotoId] || "category_reference";
  const photoBadge = photo => ({
    craft_example: "同技艺实例",
    process_record: "工序展示参照",
    category_reference: "非本项目参照"
  })[photoType(photo)];
  const materialColor = id => enrichment.materialColors.find(color => color.materialId === id)?.hex || materialById.get(id)?.color || "#8a8a82";

  const hexFromRgb = (r, g, b) => `#${[r, g, b].map(value => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  const colorDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  function observedColorName([r, g, b], index) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    const light = (max + min) / 2;
    let hue = 0;
    if (delta) {
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
    }
    if (hue < 0) hue += 360;
    const family = delta < 18 ? "灰" : hue < 18 || hue >= 345 ? "朱" : hue < 48 ? "赭" : hue < 72 ? "黄" : hue < 165 ? "青绿" : hue < 205 ? "青" : hue < 258 ? "蓝" : hue < 315 ? "紫" : "绛";
    const tone = light < 78 ? "深" : light > 190 ? "浅" : "";
    return `图像${tone}${family}${index + 1}`;
  }

  async function extractPalette(file) {
    const img = new Image(); img.src = file;
    try { await img.decode(); } catch { return []; }
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(img, 0, 0, 64, 64);
    const pixels = context.getImageData(0, 0, 64, 64).data;
    const bins = new Map();
    let validPixels = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 180) continue;
      const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
      const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
      if (light < 12 || light > 247) continue;
      validPixels++;
      const key = rgb.map(value => Math.floor(value / 32)).join(",");
      const bin = bins.get(key) || { sum: [0, 0, 0], count: 0 };
      rgb.forEach((value, channel) => bin.sum[channel] += value);
      bin.count++; bins.set(key, bin);
    }
    const selected = [];
    [...bins.values()].sort((a, b) => b.count - a.count).forEach(bin => {
      const rgb = bin.sum.map(value => Math.round(value / bin.count));
      if (selected.length < 12 && bin.count >= 4 && selected.every(color => colorDistance(color.rgb, rgb) > 28)) {
        selected.push({ rgb, weight: bin.count / validPixels });
      }
    });
    return selected;
  }

  async function buildObservedColorNetwork() {
    const originals = enrichment.photos.filter(photo => !photo.derived);
    const paletteByFile = new Map();
    await Promise.all([...new Set(originals.map(photo => photo.file))].map(async file => paletteByFile.set(file, await extractPalette(file))));
    enrichment.projectColors = enrichment.projectColors.filter(color => color.role !== "来源图像观察色");
    originals.forEach(photo => {
      photo.colors = (paletteByFile.get(photo.file) || []).map(({rgb, weight}, index) => ({ name: observedColorName(rgb, index), hex: hexFromRgb(...rgb), weight, kind: "image_sample" }));
      photo.colors.forEach((color, index) => enrichment.projectColors.push({
        id: `C-${photo.id}-${index + 1}`, projectId: photo.projectId, photoId: photo.id,
        name: color.name, hex: color.hex, role: "来源图像观察色"
      }));
    });
    enrichment.photos.filter(photo => photo.derived).forEach(photo => { photo.colors = sourcePhoto(photo).colors || []; });
    colorData.observedMaterialPalettes = DATA.materials.map(material => {
      const values = originals.filter(photo => projectById.get(photo.projectId)?.materials.includes(material.id)).flatMap(photo => photo.colors || []);
      const unique = values.filter((color, index) => values.findIndex(item => colorDistance(
        [parseInt(item.hex.slice(1, 3), 16), parseInt(item.hex.slice(3, 5), 16), parseInt(item.hex.slice(5, 7), 16)],
        [parseInt(color.hex.slice(1, 3), 16), parseInt(color.hex.slice(3, 5), 16), parseInt(color.hex.slice(5, 7), 16)]
      ) < 36) === index).slice(0, 6);
      return { materialId: material.id, colors: unique };
    });
  }

  function relatedPhotos(p) {
    return enrichment.photos.map(photo => {
      const sourceProject = projectById.get(photo.projectId);
      if (!sourceProject) return null;
      const attached = photo.projectId === p.id;
      const shared = sourceProject.materials.filter(id => p.materials.includes(id));
      const sameCraftFamily = sourceProject.techniqueCategory === p.techniqueCategory;
      if (!attached && (!shared.length || !sameCraftFamily)) return null;
      const evidence = { craft_example: 6, process_record: 3, category_reference: 0 }[photoType(photo)] || 0;
      return { photo, sourceProject, attached, shared, score: (attached ? 100 : 0) + shared.length * 10 + evidence };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.photo.id.localeCompare(b.photo.id));
  }

  let eraDirect = false;
  function setEraFromSlider(direct = false) {
    state.periodMode = 'cumulative'; state.periodFrom = null;
    const index = Math.max(0,Math.min(DATA.periods.length,Math.round(Number(els.eraSlider.value))));
    eraDirect = direct;
    state.period = index ? DATA.periods[index - 1].name : null;
    state.project = null;
    updateView();
    eraDirect = false;
  }

  function stopTimeline() {
    state.timelinePlaying = false;
    clearInterval(timelineTimer);
    timelineTimer = null;
    els.timelinePlay.classList.remove("playing");
    els.timelinePlay.querySelector("span").textContent = "▶";
    els.timelinePlay.querySelector("small").textContent = "推进";
    els.timelinePlay.setAttribute("aria-label", "播放时间轴");
  }

  function toggleTimeline() {
    if (state.timelinePlaying) return stopTimeline();
    state.timelinePlaying = true;
    els.timelinePlay.classList.add("playing");
    els.timelinePlay.querySelector("span").textContent = "Ⅱ";
    els.timelinePlay.querySelector("small").textContent = "暂停";
    els.timelinePlay.setAttribute("aria-label", "暂停时间轴");
    if (state.period === DATA.periods[DATA.periods.length-1].name) {els.eraSlider.value = "0";state.period=null;}
    const advance = () => {
      const current = state.period ? DATA.periods.findIndex(p=>p.name===state.period)+1 : 0;
      const next = current + 1;
      if (next > DATA.periods.length) return stopTimeline();
      els.eraSlider.value = String(next);
      setEraFromSlider();
    };
    advance();
    timelineTimer = setInterval(advance, 1450);
  }

  function setView(view) {
    state.analysisView = null;
    const previousView = document.body.dataset.view;
    state.view = view;
    document.body.dataset.view = view;
    document.getElementById("toggleComposition").hidden = view !== "map";
    document.getElementById("toggleDetail").hidden = false;
    document.getElementById("toggleDetail").textContent = view === "people" ? "人物详情" : "工艺详情";
    document.getElementById("peopleFilterGroup").hidden = view !== "people";
    document.querySelector(".detail-rail-heading b").textContent = view === "people" ? "细读一人" : "细读一艺";
    document.querySelector(".detail-rail-heading small").textContent = view === "people" ? "循姓名读见作品与传承" : "从材料看见成器之路";
    els.detailSheet.setAttribute("aria-label", view === "people" ? "人物详情" : "工艺详情");
    els.detailSheet.querySelector('[data-dismiss-panel="detail"]').setAttribute("aria-label", view === "people" ? "收起人物详情" : "收起工艺详情");
    document.querySelector('#sheetEmpty b').innerHTML = view === "people" ? "循姓名\n读见作品与传承".replace("\n", "<br>") : "从一处手艺<br>读见多重关系";
    document.querySelector('#sheetEmpty p').textContent = view === "people" ? "点击人物网络中的姓名，阅读档案并循关联继续探索；点击空白回到未选择状态。" : "点选地图上的材色节点，阅读材料、技法、图像参照与工序。";
    if (view !== "people" && state.person) closeDetail(false);
    if (view === "people" && (state.project || !els.regionContent.hidden)) closeDetail(false);
    updateGalleryControls();
    els.mapFrame.hidden = view !== "map";
    els.galleryFrame.hidden = view === "map" || view === "people";
    document.getElementById("peopleFrame").hidden = view !== "people";
    els.galleryScene.hidden = view !== "grid";
    els.galleryGrid.hidden = view !== "grid";
    els.spectrumScene.hidden = view !== "spectrum";
    els.galleryTitle.textContent = view === "spectrum" ? "材色环" : "百工图阵";
    els.galleryTitle.previousElementSibling.textContent = view === "spectrum" ? "MATERIAL COLOUR ATLAS" : "MATERIAL IMAGE ATLAS";
    els.galleryMethod.textContent = view === "spectrum"
      ? "圆周依色相排列，由内向外饱和度增加；每个小图对应一个图片采样色。悬停预览，点击固定，再细读作品。"
      : "一个卡片对应一张独立来源图像；不使用同图裁切扩充数量，作者、授权与关系类型均可回查。";
    document.querySelectorAll(".view-button[data-view]").forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const url = new URL(location.href);
    if (view === "map") url.searchParams.delete("view"); else url.searchParams.set("view", view);
    history.replaceState(null, "", url);
    updateGallery();
    updateView(false);
    applyGalleryTransform();
    document.dispatchEvent(new Event('atlas-view-changed'));
    if(previousView && previousView!==view)window.AtlasMotion?.enter(view==='people'?document.getElementById('peopleFrame'):view==='map'?els.mapFrame:view==='grid'?els.galleryScene:els.spectrumScene,.48);
  }

  function photoCard(photo, className) {
    const p = projectById.get(photo.projectId);
    const card = document.createElement("button");
    card.type = "button";
    card.className = className;
    card.dataset.projectId = p.id;
    card.dataset.photoId = photo.id;
    card.title = `${photo.title}｜${p.name}｜${photoBadge(photo)}`;
    card.setAttribute("aria-label", card.title);
    const img = document.createElement("img");
    img.src = photo.file;
    img.style.objectPosition = photo.objectPosition || "50% 50%";
    img.alt = "";
    img.loading = "lazy";
    card.appendChild(img);
    if (photo.colors?.length) {
      const palette = document.createElement("span");
      palette.className = "card-palette";
      photo.colors.forEach(color => { const swatch = document.createElement("i"); swatch.style.background = color.hex; palette.appendChild(swatch); });
      card.appendChild(palette);
    }
    card.addEventListener("click", () => selectProject(p.id, photo.id));
    return card;
  }

  function applyGalleryTransform() {
    if (!els.galleryGrid) return;
    els.galleryGrid.style.transform = `translateZ(${state.galleryDepth}px) rotateX(${state.galleryRotX}deg) rotateY(${state.galleryRotY}deg)`;
    const morph = state.galleryMorph;
    els.galleryScene.dataset.morph = morph.toFixed(4);
    const fit = Math.max(.3, Math.min(1, (els.galleryScene.clientWidth - 160) / 1000, (els.galleryScene.clientHeight - 170) / 720));
    const cardScale = Math.max(.48, Math.min(.86, Math.sqrt(30 / enrichment.photos.length)));
    const rx = state.galleryRotX * Math.PI / 180, ry = state.galleryRotY * Math.PI / 180;
    const cards = [...els.galleryGrid.querySelectorAll(".gallery-card")].map(card => {
      const bx = Number(card.dataset.x || 0), by = Number(card.dataset.y || 0), bz = Number(card.dataset.z || 0);
      const x = (bx * (1 + .48 * morph) + Number(card.dataset.scatterX || 0) * morph) * fit;
      const y = (by * (1 + .28 * morph) + Number(card.dataset.scatterY || 0) * morph) * fit;
      const z = bz * (1 - .26 * morph) * fit;
      // Rotate positions with the sphere, then cancel its orientation on each card.
      // Camera-space coordinates give a bounded surface tilt with upright lettering.
      const cx = Math.cos(ry) * x + Math.sin(ry) * z;
      const cz = -Math.sin(ry) * x + Math.cos(ry) * z;
      const cy = Math.cos(rx) * y - Math.sin(rx) * cz;
      const depth = Math.sin(rx) * y + Math.cos(rx) * cz;
      const perspective = 1050 / (1050 - depth - state.galleryDepth);
      return { card, cx, cy, depth, perspective, sx: cx * perspective, sy: cy * perspective };
    });
    const active = document.activeElement?.closest('.gallery-card');
    let focusId = active && els.galleryGrid.contains(active) ? active.dataset.photoId : null;
    if (galleryPointer && !galleryFlat) {
      const nearest = cards.filter(({card}) => !card.classList.contains('dimmed')).map(item => ({...item, distance: Math.hypot(item.sx - galleryPointer.x, item.sy - galleryPointer.y)})).sort((a,b) => a.distance - b.distance)[0];
      if (nearest?.distance < 64) focusId = nearest.card.dataset.photoId;
    }
    galleryFocusId = galleryFlat ? null : focusId;
    cards.forEach(({card, cx, cy, depth, perspective, sx, sy}) => {
      const focused = !galleryFlat && card.dataset.photoId === focusId;
      card.classList.toggle('is-focused', focused);
      card.dataset.screenX = sx.toFixed(2); card.dataset.screenY = sy.toFixed(2);
      let pushX = 0, pushY = 0;
      if (galleryPointer && !focused && !galleryFlat) {
        const dx = sx - galleryPointer.x, dy = sy - galleryPointer.y;
        const distance = Math.hypot(dx, dy), radius = 180;
        if (distance < radius) {
          const angle = distance > .1 ? Math.atan2(dy, dx) : Number(card.dataset.x) * .01;
          const push = (radius - distance) * .95;
          pushX = Math.cos(angle) * push / perspective; pushY = Math.sin(angle) * push / perspective;
        }
      }
      let scale = cardScale;
      if (focused) {
        depth = 440 - state.galleryDepth;
        const frontPerspective = 1050 / (1050 - 440);
        cx = sx / frontPerspective; cy = sy / frontPerspective;
        scale = 1.22 / frontPerspective;
      } else { cx += pushX; cy += pushY; }
      // Convert screen-aligned movement back into the rotating sphere's coordinates.
      const y = Math.cos(rx) * cy + Math.sin(rx) * depth;
      const z = -Math.sin(rx) * cy + Math.cos(rx) * depth;
      const x = Math.cos(ry) * cx - Math.sin(ry) * z;
      const localZ = Math.sin(ry) * cx + Math.cos(ry) * z;
      const tiltY = focused ? 0 : Math.max(-18, Math.min(18, cx / 410 * 18));
      const tiltX = focused ? 0 : Math.max(-12, Math.min(12, -cy / 350 * 12));
      card.style.transform = `translate3d(${x}px,${y}px,${localZ}px) rotateY(${-state.galleryRotY}deg) rotateX(${-state.galleryRotX}deg) rotateY(${tiltY}deg) rotateX(${tiltX}deg) scale(${scale})`;
    });
  }

  function animateGallery(target) {
    cancelAnimationFrame(galleryAnimation);
    const from = state.galleryMorph;
    const start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1400;
    const frame = now => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const eased = t * t * t * (t * (t * 6 - 15) + 10);
      state.galleryMorph = from + (target - from) * eased;
      applyGalleryTransform();
      if (t < 1) galleryAnimation = requestAnimationFrame(frame);
      else { galleryAnimation = 0; els.galleryScene.classList.remove('morphing'); }
    };
    els.galleryScene.classList.add('morphing');
    galleryAnimation = requestAnimationFrame(frame);
  }

  function setupGallery3d() {
    let drag=null, anchor=null, suppressClick=false;
    const motion=document.getElementById("galleryMotion");
    const gesture=document.getElementById("galleryGesture");
    function lock(value) {
      state.galleryLocked=value;
      motion.textContent=value?"继续鼠标查看":"锁定视角";
      motion.setAttribute("aria-pressed",String(value));
      gesture.textContent=value?"鼠标靠近让开 · 悬停放大 · 拖拽转球 · 滚轮缩放":"鼠标靠近让开 · 悬停放大 · 拖拽转球 · 滚轮缩放";
      els.galleryScene.classList.toggle("locked",value);
      updateGalleryControls();
      anchor=null;
    }
    els.galleryScene.addEventListener("pointerdown",event=>{
      if(event.button!==0)return;
      if(galleryFlat)return;
      drag={x:event.clientX,y:event.clientY,rx:state.galleryRotX,ry:state.galleryRotY,moved:false};
      suppressClick=false;
    });
    els.galleryScene.addEventListener("pointermove",event=>{
      if(galleryFlat)return;
      if(drag&&event.buttons===1){
        galleryPointer=null;
        if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>4){
          drag.moved=true;els.galleryScene.classList.add("dragging");
          if(!els.galleryScene.hasPointerCapture(event.pointerId))els.galleryScene.setPointerCapture(event.pointerId);
        }
        if(drag.moved){state.galleryRotY=drag.ry+(event.clientX-drag.x)*.24;state.galleryRotX=Math.max(-65,Math.min(65,drag.rx-(event.clientY-drag.y)*.18));applyGalleryTransform();}
        return;
      }
      if(event.pointerType==="touch")return;
      const bounds=els.galleryScene.getBoundingClientRect();
      galleryPointer={x:event.clientX-bounds.left-bounds.width/2,y:event.clientY-bounds.top-bounds.height/2};
      if(!galleryPointerFrame)galleryPointerFrame=requestAnimationFrame(()=>{galleryPointerFrame=0;applyGalleryTransform();});
      if(state.galleryLocked||galleryFocusId)return;
      if(!anchor)anchor={x:event.clientX,y:event.clientY,rx:state.galleryRotX,ry:state.galleryRotY};
      state.galleryRotY=anchor.ry+(event.clientX-anchor.x)*.12;
      state.galleryRotX=Math.max(-65,Math.min(65,anchor.rx-(event.clientY-anchor.y)*.09));
      applyGalleryTransform();
    });
    const release=event=>{
      if(drag?.moved){suppressClick=true;lock(true);}
      drag=null;els.galleryScene.classList.remove("dragging");
      if(els.galleryScene.hasPointerCapture(event.pointerId))els.galleryScene.releasePointerCapture(event.pointerId);
    };
    els.galleryScene.addEventListener("pointerup",release);
    els.galleryScene.addEventListener("pointercancel",release);
    els.galleryScene.addEventListener("pointerleave",()=>{anchor=null;galleryPointer=null;applyGalleryTransform();});
    els.galleryGrid.addEventListener('focusin',applyGalleryTransform);
    els.galleryGrid.addEventListener('focusout',()=>requestAnimationFrame(applyGalleryTransform));
    els.galleryScene.addEventListener("click",event=>{
      if(suppressClick){suppressClick=false;event.preventDefault();event.stopPropagation();return;}
      lock(true);
    },true);
    els.galleryScene.addEventListener("wheel",event=>{
      if(galleryFlat)return;
      event.preventDefault();state.galleryDepth=Math.max(-320,Math.min(260,state.galleryDepth+(event.deltaY>0?-28:28)));applyGalleryTransform();
    },{passive:false});
    els.galleryScene.addEventListener("keydown",event=>{
      if(event.target!==els.galleryScene)return;
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)){
        event.preventDefault();lock(true);
        state.galleryRotY+=event.key==="ArrowLeft"?-3:event.key==="ArrowRight"?3:0;
        state.galleryRotX=Math.max(-65,Math.min(65,state.galleryRotX+(event.key==="ArrowUp"?3:event.key==="ArrowDown"?-3:0)));applyGalleryTransform();
      }
    });
    motion.addEventListener("click",()=>{
      if(state.view==='grid'&&document.body.classList.contains('camera-hands-active')){document.getElementById('cameraHandsToggle').click();return;}
      if(state.view === "spectrum") { state.spectrumLinksVisible = !state.spectrumLinksVisible; updateGalleryControls(); }
      else lock(!state.galleryLocked);
    });
    document.getElementById("galleryReset").addEventListener("click",()=>{
      if(state.view === "spectrum") { spectrumAtlas?.clear(); resetAll(); return; }
      galleryPointer=null;
      state.galleryGathered = true; updateGalleryControls(); animateGallery(0);
      state.galleryRotX=-3;state.galleryRotY=0;state.galleryDepth=0;state.gallerySpread=1;lock(true);applyGalleryTransform();
    });
    document.getElementById('galleryLayout').addEventListener('click',event=>{
      galleryFlat=!galleryFlat;galleryPointer=null;galleryFocusId=null;
      els.galleryScene.classList.toggle('flat-view',galleryFlat);
      event.currentTarget.textContent=galleryFlat?'返回球形':'平铺查看';
      event.currentTarget.setAttribute('aria-pressed',String(galleryFlat));
      gesture.hidden=galleryFlat;applyGalleryTransform();
    });
    els.galleryScatter.addEventListener("click",()=>{
      if(state.view === "spectrum") { state.spectrumMatchesOnly = !state.spectrumMatchesOnly; updateGalleryControls(); return; }
      state.galleryGathered=!state.galleryGathered; updateGalleryControls();
      els.galleryScene.classList.toggle("gathered",state.galleryGathered);animateGallery(state.galleryGathered ? 0 : 1);
    });
    lock(false);
    new ResizeObserver(applyGalleryTransform).observe(els.galleryScene);
  }

  function renderGallery() {
    els.galleryGrid.replaceChildren();



    const photos = enrichment.photos.filter(photo => projectById.has(photo.projectId));
    const golden = Math.PI * (3 - Math.sqrt(5));
    photos.forEach((photo, index) => {
      const p = projectById.get(photo.projectId);
      const materialIndex = DATA.materials.findIndex(m => m.id === p.materials[0]);
      const yNorm = 1 - 2 * (index + .5) / Math.max(photos.length, 1);
      const radial = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const angle = index * golden + materialIndex * .16;
      const card = photoCard(photo, "gallery-card");
      card.dataset.x = (Math.cos(angle) * radial * 410).toFixed(1);
      card.dataset.y = (yNorm * 245).toFixed(1);
      card.dataset.z = (Math.sin(angle) * radial * 350).toFixed(1);
      card.dataset.scatterX = (Math.sin(index * 5.13) * 64).toFixed(1);
      card.dataset.scatterY = (Math.cos(index * 3.71) * 44).toFixed(1);
      card.style.setProperty("--card-color", materialColor(p.materials[0]));
      const caption = document.createElement("span");
      caption.className = "gallery-card-caption";
      caption.innerHTML = `<b>${photo.title}</b><small>${materialById.get(p.materials[0]).name} · ${p.techniqueCategory}</small>`;
      card.appendChild(caption);
      els.galleryGrid.appendChild(card);
    });
    applyGalleryTransform();
    spectrumAtlas = window.MaterialSpectrum.create({
      photos, projectById, photoBadge, photoUrl, onSelect: selectProject,
      host: document.getElementById('spectrumCloud')
    });
    updateGallery();
  }

  function updateGallery() {
    const hasFilter = Boolean(state.materials.length || state.technique || state.use || state.period || state.province || state.query);
    const photoMatches = enrichment.photos.filter(photo => {
      const p = projectById.get(photo.projectId);
      return p && matches(p);
    }).length;
    els.galleryCount.textContent = `${photoMatches} / ${enrichment.photos.length} 张独立来源图像`;
    if (state.view === 'spectrum' && spectrumAtlas) {
      spectrumAtlas.update(matches, state.project);
      els.galleryCount.textContent = `${photoMatches} / ${enrichment.photos.length} 张图像 · ${spectrumAtlas.count(matches)} 个采样色`;
    }
    els.galleryFrame.querySelectorAll("[data-project-id]").forEach(node => {
      const p = projectById.get(node.dataset.projectId);
      node.classList.toggle("dimmed", hasFilter && !matches(p) && state.project !== p.id);
      node.classList.toggle("selected", state.project === p.id);
    });
  }

  const el = (name, attrs = {}, text = "") => {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  };

  const project = ([lon, lat]) => ({
    x: mapBox.x + ((lon - geoBounds.minLon) / (geoBounds.maxLon - geoBounds.minLon)) * mapBox.width,
    y: mapBox.y + ((geoBounds.maxLat - lat) / (geoBounds.maxLat - geoBounds.minLat)) * mapBox.height
  });

  const geometryPath = geometry => {
    const polygonPath = rings => rings.map(ring => ring.map((coord, i) => {
      const p = project(coord);
      return `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ") + " Z").join(" ");
    if (geometry.type === "Polygon") return polygonPath(geometry.coordinates);
    if (geometry.type === "MultiPolygon") return geometry.coordinates.map(polygonPath).join(" ");
    return "";
  };

  const shortProvince = name => name
    .replace(/壮族自治区|回族自治区|维吾尔自治区|特别行政区|自治区|省|市/g, "")
    .replace("内蒙古", "内蒙古");

  const useGroup = window.CraftAtlas.useGroup;

  const projectStartIndex = p => window.AtlasQuery.originIndex(p);

  const periodMatch = (p, period) => {
    return window.AtlasQuery.periodMatch(p, {...state, period}, DATA);
  };

  const searchText = p => window.AtlasQuery.searchText(p,DATA);

  const matches = p => window.AtlasQuery.matches(p, state, DATA, searchText(p));

  const matchesWithoutProvince = p =>
    (!state.materials.length || p.materials.some(id => state.materials.includes(id))) &&
    (!state.technique || p.techniqueCategory === state.technique) &&
    (!state.use || p.uses.map(useGroup).includes(state.use)) &&
    (!state.period || periodMatch(p, state.period)) &&
    (!state.query || state.query.split(/\s+/).every(part => searchText(p).includes(part)));

  // Faceted counts keep the selected dimension available for comparison and cancellation.
  const matchesWithoutMaterial = p =>
    (!state.technique || p.techniqueCategory === state.technique) &&
    (!state.use || p.uses.map(useGroup).includes(state.use)) &&
    (!state.period || periodMatch(p, state.period)) &&
    (!state.province || p.province === state.province) &&
    (!state.query || state.query.split(/\s+/).every(part => searchText(p).includes(part)));

  function chooseFacet(kind, id) {
    stopTimeline();
    const key = kind === "material" ? "material" : "province";
    state[key] = state[key] === id ? null : id;
    state.project = null;
    hideTooltip();
    updateView();
  }

  function clearFacet(key) {
    stopTimeline();
    if (key === 'material') state.materials = [];
    if (key === 'period') { state.periodMode = 'cumulative'; state.periodFrom = null; }
    state[key] = key === "query" ? "" : null;
    if (key === "query") els.searchInput.value = "";
    state.project = null;
    updateView();
  }

  const curve = (a, b, bend = .18) => {
    const dx = b.x - a.x;
    const c1 = { x: a.x + dx * .38, y: a.y + (b.y - a.y) * bend };
    const c2 = { x: b.x - dx * .34, y: b.y - (b.y - a.y) * bend };
    return `M${a.x},${a.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`;
  };

  function buildControls() {
    const techniqueIconByName=new Map(window.CRAFT_ICONS.filter(icon=>icon.group==='technique').map(icon=>[icon.name,icon.id]));
    const useIconByName=new Map(window.CRAFT_ICONS.filter(icon=>icon.group==='use').map(icon=>[icon.name,icon.id]));
    els.clearRegion.addEventListener("click", () => clearFacet("province"));
    document.getElementById("regionBack").addEventListener("click", () => clearFacet("province"));
    document.getElementById("expandRegions").addEventListener("click", () => {
      state.regionsExpanded = !state.regionsExpanded;
      renderOrbitOverview(DATA.projects.filter(matches));
    });
    DATA.materials.forEach(m => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip material-filter";
      button.dataset.id = m.id;
      button.style.setProperty("--material-color", m.color);
      button.innerHTML = `${window.craftIconSvg(m.id)}<span>${m.name}</span><small>${m.projectCount}</small>`;
      button.title = `${m.name} · ${m.projectCount} 个项目`;
      button.addEventListener("click", () => {
        state.material = state.material === m.id ? null : m.id;
        state.project = null;
        updateView();
      });
      els.materialFilters.appendChild(button);
    });

    techniqueCategories.forEach(name => {
      const count = DATA.projects.filter(p => p.techniqueCategory === name).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip technique-filter";
      button.dataset.name = name;
      button.innerHTML = `${window.craftIconSvg(techniqueIconByName.get(name))}<span>${name}</span><small>${count}</small>`;
      button.addEventListener("click", () => {
        state.technique = state.technique === name ? null : name;
        state.project = null;
        updateView();
      });
      els.techniqueFilters.appendChild(button);
    });

    useGroups.forEach(name => {
      const count = DATA.projects.filter(p => p.uses.map(useGroup).includes(name)).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip use-filter";
      button.dataset.name = name;
      button.innerHTML = `${window.craftIconSvg(useIconByName.get(name))}<span>${name}</span><small>${count}</small>`;
      button.addEventListener("click", () => {
        state.use = state.use === name ? null : name;
        state.project = null;
        updateView();
      });
      els.useFilters.appendChild(button);
    });

    els.eraSlider.max = String(DATA.periods.length);
    els.eraSlider.step = 'any';
    els.eraTicks.replaceChildren();
    els.timelineBars.replaceChildren();
    const startCounts = DATA.periods.map((_, index) => DATA.projects.filter(p => projectStartIndex(p) === index).length);
    const maxStartCount = Math.max(...startCounts, 1);
    ["全", ...DATA.periods.map(period => period.name)].forEach((name, index) => {
      const label = document.createElement("button");
      label.type = "button";
      label.textContent = name;
      label.title = index ? DATA.periods[index - 1].range : "不限时代";
      label.addEventListener("click", () => { els.eraSlider.value = String(index); setEraFromSlider(); });
      els.eraTicks.appendChild(label);
    });
    startCounts.forEach((count, index) => {
      const bar = document.createElement("i");
      bar.style.setProperty("--bar", `${Math.max(12, count / maxStartCount * 100)}%`);
      bar.title = `${DATA.periods[index].name}：${count} 项技艺的起源线索进入资料`;
      els.timelineBars.appendChild(bar);
    });
    els.eraSlider.addEventListener("input", () => { stopTimeline(); setEraFromSlider(true); });
    els.timelinePlay.addEventListener("click", toggleTimeline);
    document.querySelectorAll(".view-button[data-view]").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));

    document.querySelectorAll("[data-layer]").forEach(input => input.addEventListener("change", event => {
      state.layers[event.target.dataset.layer] = event.target.checked;
      updateView();
    }));

    document.getElementById("resetAll").addEventListener("click", resetAll);
    document.querySelectorAll("[data-select-all]").forEach(button => button.addEventListener("click", () => {
      state[button.dataset.selectAll] = null;
      if (button.dataset.selectAll === 'material') state.materials = [];
      state.project = null;
      closeDetail(false);
      updateView(false);
    }));
    document.getElementById("closeDetail").addEventListener("click", () => {
      if (state.project) return closeDetail();
      state.province = null;
      closeDetail(false);
      updateView(false);
    });
    document.getElementById("relationBack").addEventListener("click", () => {
      const focus = document.getElementById("relationFocus");
      focus.hidden = true;
      if (state.project) markRelationSelection(projectById.get(state.project));
      const origin = [...document.querySelectorAll("[data-relation-kind]")].find(node => node.dataset.relationKind === focus.dataset.kind && node.dataset.relationKey === focus.dataset.key && node.getBoundingClientRect().width);
      origin?.focus({ preventScroll: true });
      document.getElementById("detailScroll").scrollTop = 0;
    });
    els.visitRegion.addEventListener("click", () => visitNext("region"));
    els.visitMaterial.addEventListener("click", () => visitNext("material"));
    els.visitAll.addEventListener("click", () => { state.project = null; updateView(false); });
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value.trim().toLocaleLowerCase();
      updateView();
    });
    els.searchForm.addEventListener("submit", event => {
      event.preventDefault();
      if (state.view === "people") return peopleAtlas?.selectFirst();
      const first = DATA.projects.find(matches);
      if (first) selectProject(first.id);
    });
    els.clearSearch.addEventListener("click", () => {
      els.searchInput.value = "";
      state.query = "";
      updateView();
      els.searchInput.focus();
    });
    els.searchInput.addEventListener("keydown", event => {
      if (event.key === "Escape") els.clearSearch.click();
    });
  }

  function renderSearchResults(projects) {
    els.clearSearch.hidden = !state.query;
    els.searchResults.hidden = !state.query;
    els.searchResults.replaceChildren();
    if (!state.query) return;
    if (state.view === "people") { peopleAtlas?.renderSearchResults(els.searchResults); return; }
    if (!projects.length) {
      const empty = document.createElement("p");
      empty.textContent = "未找到对应技艺，可换一条线索试试。";
      els.searchResults.appendChild(empty);
      return;
    }
    projects.slice(0, 8).forEach(p => {
      const button = document.createElement("button");
      button.type = "button";
      const name = document.createElement("b");
      name.textContent = p.name;
      const place = document.createElement("small");
      place.textContent = `${p.province} · ${p.techniqueCategory}`;
      button.append(name, place);
      button.addEventListener("click", () => selectProject(p.id));
      els.searchResults.appendChild(button);
    });
    if (projects.length > 8) {
      const more = document.createElement("p");
      more.textContent = `另有 ${projects.length - 8} 项已在图中高亮`;
      els.searchResults.appendChild(more);
    }
  }

  function renderMap(geo) {
    geo.features.forEach(feature => {
      const name = feature.properties.name;
      provinceFeatures.set(name, feature);
      const centerRaw = feature.properties.centroid || feature.properties.center;
      if (centerRaw) provinceCenters.set(name, project(centerRaw));

      const path = el("path", {
        d: geometryPath(feature.geometry),
        class: "province-shape",
        "data-province": name,
        "aria-label": `${name}，点击筛选`,
        tabindex: "0"
      });
      path.addEventListener("click", event => {
        event.stopPropagation();
        chooseFacet("region", name);
      });
      path.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") path.dispatchEvent(new MouseEvent("click"));
      });
      path.addEventListener("pointerenter", event => showTooltip(event, `<b>${name}</b><span>${DATA.projects.filter(p => p.province === name).length} 项收录技艺 · 点击聚焦</span>`));
      path.addEventListener("pointerleave", hideTooltip);
      els.mapLayer.appendChild(path);
      provinceElements.set(name, path);
    });

    const hatch = el("path", {
      d: geo.features.map(f => geometryPath(f.geometry)).join(" "),
      class: "map-outline-hatch"
    });
    els.mapLayer.appendChild(hatch);

    const labelNames = ["北京市", "河北省", "山西省", "江苏省", "浙江省", "安徽省", "福建省", "江西省", "湖南省", "广东省", "海南省", "四川省", "贵州省", "云南省", "西藏自治区"];
    labelNames.forEach(name => {
      const pos = provinceCenters.get(name);
      if (!pos) return;
      const label = el("text", { x: pos.x, y: pos.y - 16, class: "province-label minor" }, shortProvince(name));
      els.annotationLayer.appendChild(label);
    });
  }

  function calculatePositions() {
    const byProvince = new Map();
    DATA.projects.forEach(p => {
      const key = p.province === "多地区" ? "北京市" : p.province;
      if (!byProvince.has(key)) byProvince.set(key, []);
      byProvince.get(key).push(p);
    });

    byProvince.forEach((projects, province) => {
      const center = provinceCenters.get(province) || { x: 810, y: 380 };
      projects.forEach((p, i) => {
        if (projects.length === 1) return projectPositions.set(p.id, { ...center });
        const angle = i * 2.39996;
        const radius = 15 + 14 * Math.sqrt(i);
        projectPositions.set(p.id, {
          x: center.x + Math.cos(angle) * radius,
          y: center.y + Math.sin(angle) * radius * .72
        });
      });
    });

  }

  function renderDensity() {
    const counts = new Map();
    DATA.projects.forEach(p => counts.set(p.province, (counts.get(p.province) || 0) + 1));
    counts.forEach((count, province) => {
      const pos = provinceCenters.get(province);
      if (!pos) return;
      const halo = el("circle", {
        cx: pos.x, cy: pos.y, r: 13 + count * 6,
        class: "density-halo", fill: count > 4 ? "#a23b32" : count > 2 ? "#a88743" : "#31596b",
        opacity: Math.min(.06 + count * .022, .19), "data-province": province
      });
      els.densityLayer.appendChild(halo);
    });
  }

  const polar = (cx, cy, radius, degrees) => {
    const angle = (degrees - 90) * Math.PI / 180;
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
  };

  const arcPath = (radius, start, end) => {
    const a = polar(120, 120, radius, end);
    const b = polar(120, 120, radius, start);
    return `M${a.x.toFixed(2)},${a.y.toFixed(2)} A${radius},${radius} 0 ${end - start > 180 ? 1 : 0} 0 ${b.x.toFixed(2)},${b.y.toFixed(2)}`;
  };

  function renderOrbitOverview(matchingProjects) {
    const signature=JSON.stringify([state.province,state.material,state.technique,state.use,state.period,state.query,state.regionsExpanded,matchingProjects.map(p=>p.id)]);
    if(signature===orbitSignature)return;
    orbitSignature=signature;
    // The diagram compares regions and their material associations in one view.
    // Region/material selections highlight that comparison instead of collapsing it.
    const context = DATA.projects.filter(p =>
      (!state.technique || p.techniqueCategory === state.technique) &&
      (!state.use || p.uses.map(useGroup).includes(state.use)) &&
      (!state.period || periodMatch(p, state.period)) &&
      (!state.query || state.query.split(/\\s+/).every(part => searchText(p).includes(part))));
    const regionNames = [...new Set(context.map(p => p.province))];
    const rows = regionNames.map(name => {
      const projects = context.filter(p => p.province === name);
      return { name, projects, count: projects.length,
        materials: DATA.materials.map(m => ({...m, count:projects.filter(p => p.materials.includes(m.id)).length})).filter(m => m.count) };
    }).sort((a,b) => b.count-a.count || a.name.localeCompare(b.name,"zh-CN"));
    els.regionRanking.replaceChildren();
    const shown = state.regionsExpanded ? rows : rows.filter((row,index) => index < 5 || row.name === state.province);
    const readout = document.getElementById("compositionReadout");
    const defaultReadout = () => {
      readout.textContent = state.province
        ? `${shortProvince(state.province)}${state.material ? " · "+materialById.get(state.material).name : ""}：${matchingProjects.length} 项技艺，清单已在右侧展开。`
        : state.material ? `已突出各地的${materialById.get(state.material).name}关联；点色带查看当地技艺。`
        : "点地区看技艺；点色带看该地的这种材料。";
    };
    shown.forEach(row => {
      const item = document.createElement("div");
      item.className = "composition-row";
      item.classList.toggle("selected",state.province===row.name);
      item.classList.toggle("muted",Boolean(state.province&&state.province!==row.name));
      const label = document.createElement("button");
      label.type="button"; label.className="composition-place"; label.dataset.province=row.name;
      label.textContent=shortProvince(row.name);
      label.setAttribute("aria-pressed",String(state.province===row.name));
      label.setAttribute("aria-label",`查看${row.name}，${row.count}项技艺`);
      label.addEventListener("click",()=>chooseFacet("region",row.name));
      const band=document.createElement("div"); band.className="composition-band";
      const associations=row.materials.reduce((sum,m)=>sum+m.count,0);
      row.materials.forEach(m=>{
        const segment=document.createElement("button");
        segment.type="button";segment.className="composition-segment";segment.dataset.material=m.id;segment.dataset.province=row.name;
        segment.style.setProperty("--color",materialColor(m.id));segment.style.flexGrow=m.count;
        const selected=state.province===row.name&&state.material===m.id;
        segment.setAttribute("aria-pressed",String(selected));
        segment.classList.toggle("muted",Boolean(state.material&&state.material!==m.id));
        segment.setAttribute("aria-label",`${shortProvince(row.name)} · ${m.name}：${m.count}项技艺，材料关联占比${Math.round(m.count/associations*100)}%`);
        const preview=()=>{readout.textContent=`${shortProvince(row.name)} · ${m.name}：${m.count}项技艺。点击同时选择这个地区与材料。`;};
        segment.addEventListener("pointerenter",preview);segment.addEventListener("focus",preview);
        segment.addEventListener("pointerleave",defaultReadout);segment.addEventListener("blur",defaultReadout);
        segment.addEventListener("click",()=>{
          stopTimeline();state.project=null;
          if(selected){state.province=null;state.material=null;}else{state.province=row.name;state.material=m.id;}
          updateView();
        });
        band.appendChild(segment);
      });
      const count=document.createElement("span");count.className="composition-count";
      count.textContent=state.material ? row.projects.filter(p=>p.materials.includes(state.material)).length : row.count;
      item.append(label,band,count);els.regionRanking.appendChild(item);
    });
    if(!shown.length)els.regionRanking.innerHTML='<p class="stats-empty">当前条件下暂无匹配地区。</p>';
    document.getElementById("compositionScope").textContent=`${context.length}项 · ${rows.length}地`;
    defaultReadout();
    const legend=document.getElementById("compositionLegend");legend.replaceChildren();
    DATA.materials.forEach(m=>{const item=document.createElement("span");item.innerHTML=`<i style="background:${materialColor(m.id)}"></i>${m.name}`;legend.appendChild(item);});
    const expand=document.getElementById("expandRegions");
    expand.hidden=rows.length<=5;expand.setAttribute("aria-expanded",String(state.regionsExpanded));
    expand.textContent=state.regionsExpanded?"收起地区 ↑":`全部 ${rows.length} 个地区 ↓`;
    els.clearRegion.hidden=!state.province;
    els.metricRegions.textContent=new Set(matchingProjects.map(p=>p.province)).size;
    els.metricMaterials.textContent=new Set(matchingProjects.flatMap(p=>p.materials)).size;
    els.metricImages.textContent=enrichment.photos.filter(photo=>{const p=projectById.get(photo.projectId);return p&&matches(p);}).length;
    renderSelection(matchingProjects);
    const regional = DATA.projects.filter(matchesWithoutProvince);
    const maxCount=Math.max(...rows.map(row=>regional.filter(p=>p.province===row.name).length),1);
    provinceElements.forEach((node,name)=>{
      const count=regional.filter(p=>p.province===name).length;
      node.style.fill=state.material?materialColor(state.material):"#b75443";
      node.style.fillOpacity=count?String(.1+count/maxCount*.58):".025";
      node.style.strokeWidth=state.province===name?"3":count?"1.3":".7";
      node.setAttribute("aria-label",`${name}，当前筛选下${count}项技艺，点击访问地区`);
    });
  }

  function renderSelection(projects) {
    els.selectionChips.replaceChildren();
    const filters = [
      ["province", state.province && shortProvince(state.province)],
      ["material", state.materials.length && state.materials.map(id => materialById.get(id).name).join('、')],
      ["technique", state.technique], ["use", state.use], ["period", state.period], ["query", state.query]
    ].filter(([, label]) => label);
    if (!filters.length) els.selectionChips.textContent = "全国 · 全部材料";
    filters.forEach(([key, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${label} ×`;
      button.setAttribute("aria-label", `移除${label}筛选`);
      button.addEventListener("click", () => clearFacet(key));
      els.selectionChips.appendChild(button);
    });
    els.selectionCount.textContent = `${projects.length} 项技艺`;
    document.getElementById("mapSelection").classList.toggle("filtered", Boolean(filters.length));
  }

  function renderRelations() {
    relationRecords = [];
    const addPair = (type, key, first, second, color) => {
      const a = projectPositions.get(first.id);
      const b = projectPositions.get(second.id);
      if (!a || !b) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const lift = Math.min(distance * .14, 38);
      const normal = { x: -dy / distance, y: dx / distance };
      const middle = {
        x: (a.x + b.x) / 2 + normal.x * lift,
        y: (a.y + b.y) / 2 + normal.y * lift
      };
      const path = el("path", {
        d: `M${a.x},${a.y} Q${middle.x},${middle.y} ${b.x},${b.y}`,
        class: `relation-edge ${type}`,
        stroke: color,
        "stroke-width": type === "material" ? 1.1 : .85,
        opacity: type === "material" ? .13 : type === "technique" ? .09 : .065
      });
      els.relationLayer.appendChild(path);
      relationRecords.push({ element: path, type, a: first, b: second, key });
    };
    const connectGroup = (type, key, members, color, nearestOnly = false) => {
      const seen = new Set();
      members.forEach((first, i) => {
        const others = members.slice(i + 1);
        const chosen = nearestOnly
          ? others.sort((a, b) => {
              const pa = projectPositions.get(a.id), pb = projectPositions.get(b.id), origin = projectPositions.get(first.id);
              return Math.hypot(pa.x - origin.x, pa.y - origin.y) - Math.hypot(pb.x - origin.x, pb.y - origin.y);
            }).slice(0, 3)
          : others;
        chosen.forEach(second => {
          const pair = [first.id, second.id].sort().join(":");
          if (seen.has(pair)) return;
          seen.add(pair);
          addPair(type, key, first, second, color);
        });
      });
    };
    DATA.materials.forEach(m => {
      connectGroup("material", m.id, DATA.projects.filter(p => p.materials.includes(m.id)), m.color);
    });
    [...new Set(DATA.projects.flatMap(p => p.techniques))].forEach(name => {
      connectGroup("technique", name, DATA.projects.filter(p => p.techniques.includes(name)), "#527f9b");
    });
    [...new Set(DATA.projects.flatMap(p => p.uses))].filter(name => useGroup(name) !== "流通与其他").forEach(name => {
      connectGroup("use", name, DATA.projects.filter(p => p.uses.includes(name)), "#b26649", true);
    });
  }

  function renderProjects() {
    DATA.projects.forEach(p => {
      const pos = projectPositions.get(p.id);
      const g = el("g", {
        class: "project-node", transform: `translate(${pos.x},${pos.y})`, tabindex: "0", role: "button",
        "aria-label": `${p.name}，${p.province}${p.city ? ` ${p.city}` : ""}`
      });
      g.dataset.projectId = p.id;
      const size = (6.3 + Math.min(p.materials.length * 1.2, 3.6)) * 1.35;
      g.append(el("circle", { class: "project-ring", r: size + 3 }), el("circle", { class: "project-core", r: size }));
      p.materials.forEach((id, index) => {
        const angleA = -Math.PI / 2 + index * Math.PI * 2 / p.materials.length;
        const angleB = -Math.PI / 2 + (index + 1) * Math.PI * 2 / p.materials.length;
        const x1 = Math.cos(angleA) * size, y1 = Math.sin(angleA) * size;
        const x2 = Math.cos(angleB) * size, y2 = Math.sin(angleB) * size;
        const path = p.materials.length === 1
          ? el("circle", { class: "project-color", r: size, fill: materialColor(id) })
          : el("path", { class: "project-color", d: `M0,0 L${x1},${y1} A${size},${size} 0 0 1 ${x2},${y2} Z`, fill: materialColor(id) });
        g.appendChild(path);
      });
      if (enrichment.photos.some(photo => photo.projectId === p.id)) {
        g.appendChild(el("circle", { class: "photo-mark", cx: size + 5, cy: -size - 4, r: 3.5 }));
      }
      g.addEventListener("pointerenter", event => showTooltip(event, `<b>${p.name}</b><span>${p.province} · ${p.city}<br>${p.materials.map(id => materialById.get(id)?.name).join(" / ")} · ${p.techniqueCategory}</span>`));
      g.addEventListener("pointermove", moveTooltip);
      g.addEventListener("pointerleave", hideTooltip);
      g.addEventListener("click", event => {
        event.stopPropagation();
        selectProject(p.id);
      });
      g.addEventListener("keydown", event => { if (event.key === "Enter") selectProject(p.id); });
      els.projectLayer.appendChild(g);
      projectElements.set(p.id, g);
    });
  }

  function selectProject(id, photoId = null) {
    state.selectedMaterial = null; state.selectedPoint = null;
    state.photo = photoId;
    state.project = state.project === id && !photoId ? null : id;
    if (state.project) { revealDetail(); openDetail(projectById.get(state.project)); } else closeDetail(false);
    updateView(false);
  }

  function clearFlower() {
    const cluster=els.flowerLayer.querySelector('.flower-cluster:not(.flower-retiring)');
    delete els.flowerLayer.dataset.project;
    if(!cluster)return;
    hideTooltip();
    if(retiringFlower){retiringFlower.getAnimations({subtree:true}).forEach(animation=>animation.cancel());retiringFlower.remove();retiringFlower=null;}
    if(reducedMotion.matches){cluster.remove();return;}
    cluster.classList.add('flower-retiring');cluster.setAttribute('aria-hidden','true');
    cluster.querySelectorAll('.flower-node').forEach(node=>{node.classList.remove('flower-node');node.removeAttribute('tabindex');node.removeAttribute('data-relation-kind');node.removeAttribute('data-relation-key');});
    retiringFlower=cluster;
    const animation=cluster.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-out',fill:'forwards'});
    animation.onfinish=()=>{cluster.remove();if(retiringFlower===cluster)retiringFlower=null;};
  }

  function renderFlower(p) {
    if(p&&els.flowerLayer.dataset.project===p.id&&els.flowerLayer.querySelector('.flower-node')){markRelationSelection(p);return;}
    clearFlower();
    if (!p) return;
    els.flowerLayer.dataset.project=p.id;
    const cluster=el('g',{class:'flower-cluster'});
    els.flowerLayer.appendChild(cluster);
    const center = projectPositions.get(p.id);
    const items = [
      ...p.materials.map(id => ({ kind: "material", key: id, label: materialById.get(id).name, color: materialColor(id) })),
      ...p.techniques.slice(0, 3).map(label => ({ kind: "technique", key: label, label, color: "#31596b" })),
      ...p.uses.slice(0, 3).map(label => ({ kind: "use", key: label, label, color: "#a23b32" }))
    ].slice(0, 8);
    const radius = items.length > 6 ? 76 : 66;
    const aura=el("circle", { cx: center.x, cy: center.y, r: radius + 13, class: "flower-aura" });
    cluster.appendChild(aura);
    if(!reducedMotion.matches)aura.animate([{opacity:0},{opacity:1}],{duration:440,easing:'ease-out'});
    items.forEach((item, i) => {
      const angle = -Math.PI / 2 + (i / items.length) * Math.PI * 2;
      const end = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
      const stem=el("line", { x1: center.x, y1: center.y, x2: end.x, y2: end.y, class: "flower-stem" });
      cluster.appendChild(stem);
      if(!reducedMotion.matches){
        stem.style.transformOrigin=`${center.x}px ${center.y}px`;
        stem.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)'}],{duration:380,delay:i*22,easing:'cubic-bezier(.22,.75,.24,1)',fill:'backwards'});
      }
      const node = el("g", { class: "flower-node", tabindex: "0", role: "button", "aria-pressed": "false",
        "aria-controls": "relationFocus", "aria-label": `查看${relationKind(item.kind)}：${item.label}`,
        "data-relation-kind": item.kind, "data-relation-key": item.key });
      node.appendChild(el("title", {}, `点击细读${item.label}，查看关联技艺`));
      node.appendChild(el("ellipse", {
        cx: end.x, cy: end.y, rx: 24, ry: 17,
        class: "flower-petal", stroke: item.color, transform: `rotate(${angle * 180 / Math.PI + 90} ${end.x} ${end.y})`
      }));
      const iconId=window.CraftAtlas.relationIconId(p,item.kind,item.key);
      const holder=el('g');holder.innerHTML=window.craftIconSvg(iconId);
      const icon=holder.firstElementChild;
      icon.setAttribute('x',end.x-14);icon.setAttribute('y',end.y-14);
      icon.setAttribute('width',28);icon.setAttribute('height',28);
      icon.classList.add('flower-icon');icon.style.setProperty('--icon-ink',item.color);
      node.dataset.iconId=iconId;node.appendChild(icon);
      const hint=`<b>${relationKind(item.kind)} · ${item.label}</b><span>点击查看此线索与相关技艺</span>`;
      node.addEventListener('pointerenter',event=>showTooltip(event,hint));
      node.addEventListener('pointermove',moveTooltip);
      node.addEventListener('pointerleave',hideTooltip);
      node.addEventListener('focus',()=>{const box=node.getBoundingClientRect();showTooltip({clientX:box.right,clientY:box.top},hint);});
      node.addEventListener('blur',hideTooltip);
      node.addEventListener("click", event => { event.stopPropagation(); openRelation(p, item); });
      node.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); openRelation(p, item); }
      });
      cluster.appendChild(node);
      if(!reducedMotion.matches){
        node.style.transformOrigin=`${end.x}px ${end.y}px`;
        node.animate([{opacity:0,transform:`translate(${(center.x-end.x)*.5}px,${(center.y-end.y)*.5}px) scale(.7)`},{opacity:1,transform:'translate(0px,0px) scale(1)'}],{duration:420,delay:45+i*22,easing:'cubic-bezier(.22,.75,.24,1)',fill:'backwards'});
      }
    });
    markRelationSelection(p);
  }

  function relationKind(kind) { return { material: "材料", technique: "关键技法", use: "用途与场景" }[kind]; }

  function markRelationSelection(p) {
    const focus = document.getElementById("relationFocus");
    document.querySelectorAll("[data-relation-kind]").forEach(node => {
      node.setAttribute("aria-pressed", String(!focus.hidden && focus.dataset.project === p.id &&
        node.dataset.relationKind === focus.dataset.kind && node.dataset.relationKey === focus.dataset.key));
    });
  }

  function openRelation(p, item) {
    state.selectedMaterial = item.kind === 'material' ? item.key : null;
    hideTooltip();
    openDetail(p);
    revealDetail();
    const focus = document.getElementById("relationFocus");
    focus.hidden = false;
    Object.assign(focus.dataset, { project: p.id, kind: item.kind, key: item.key });
    document.getElementById("relationKind").textContent = `${relationKind(item.kind)} · 从${p.name}展开`;
    document.getElementById("relationTitle").textContent = item.label;
    document.getElementById('relationSymbolGuide').href='icon-study.html?icon='+window.CraftAtlas.relationIconId(p,item.kind,item.key);
    const material = item.kind === "material" ? materialById.get(item.key) : null;
    document.getElementById("relationLead").textContent = material
      ? `${item.label}属于${material.category}。在${p.name}中，记录的原料为${p.rawMaterial || item.label}。`
      : item.kind === "technique"
        ? `${p.name}将“${item.label}”列为关键技法，所属技法大类为${p.techniqueCategory}。下方可继续查看相关工序与同技法项目。`
        : `${p.name}的用途与呈现场景包括“${item.label}”。从这一线索，可以继续查看其他材料、地域中的同用途技艺。`;
    const facts = document.getElementById("relationFacts");
    facts.replaceChildren();
    const entries = material
      ? [["材料来源", material.origin], ["材料特性", material.property], ["中间形态", material.intermediate]]
      : [["当前原料", p.rawMaterial], ["中间形态", p.intermediate], ["传承地域", `${p.province} · ${p.city || "多地传承"}`]];
    entries.filter(([, value]) => value).forEach(([label, value]) => {
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = label; dd.textContent = value; facts.append(dt, dd);
    });
    const process = document.getElementById("relationProcess");
    process.replaceChildren();
    if (item.kind === "technique") {
      const steps = p.process.filter(step => [step.action, step.stage].some(text => text && (text.includes(item.label) || item.label.includes(text))));
      if (!steps.length) {
        const li = document.createElement("li"); li.textContent = "现有资料记录了此技法，尚未单独列出对应工序说明。"; process.appendChild(li);
      }
      steps.forEach(step => {
        const li = document.createElement("li"), title = document.createElement("b");
        title.textContent = `工序 ${step.order} · ${step.action}`;
        li.append(title, document.createTextNode(` · ${step.description || step.stage || ""}`)); process.appendChild(li);
      });
    }
    process.hidden = item.kind !== "technique";
    const related = DATA.projects.filter(project => item.kind === "material" ? project.materials.includes(item.key)
      : item.kind === "technique" ? project.techniques.includes(item.key) : project.uses.includes(item.key));
    document.getElementById("relationSummary").textContent = `图谱中共有 ${related.length} 项技艺记录此${relationKind(item.kind)}，分布于 ${new Set(related.map(project => project.province)).size} 个省级地区。以下可继续访问其他项目，不受当前筛选限制。`;
    const list = document.getElementById("relationProjects");
    list.replaceChildren();
    related.filter(project => project.id !== p.id).forEach(project => {
      const button = document.createElement("button"); button.type = "button"; button.dataset.relationProject = project.id;
      const photo = enrichment.photos.find(photo => photo.projectId === project.id);
      if (photo) { const img = document.createElement("img"); img.src = photo.file; img.alt = ""; img.loading = "lazy"; button.appendChild(img); }
      const label = document.createElement("span"), name = document.createElement("b"), meta = document.createElement("small");
      name.textContent = project.name;
      meta.textContent = `${project.province} · ${project.techniqueCategory}${photo ? ` · ${photoBadge(photo)}` : ""}`;
      label.append(name, meta); button.appendChild(label);
      button.addEventListener("click", () => { state.photo = null; state.project = project.id; openDetail(project); updateView(false); document.getElementById("detailScroll").scrollTop = 0; });
      list.appendChild(button);
    });
    if (related.length === 1) { const empty = document.createElement("p"); empty.textContent = "当前图谱暂未收录其他同项技艺，可继续查阅本项目资料。"; list.appendChild(empty); }
    const source = document.getElementById("relationSource"); source.hidden = !p.sourceUrl; source.href = p.sourceUrl || "#";
    markRelationSelection(p);
    document.getElementById("detailScroll").scrollTop = 0;
    updateView(false);
  }

  function openRegion(name, projects) {
    state.person = null;
    document.getElementById("personContent").hidden = true;
    if (els.regionContent.hidden || els.regionName.dataset.province !== name) revealDetail();
    els.regionName.dataset.province = name;
    els.detailSheet.classList.add("has-content", "has-region");
    els.sheetEmpty.hidden = true;
    els.sheetContent.hidden = true;
    els.regionContent.hidden = false;
    els.regionName.textContent = `${shortProvince(name)} · 百工切片`;
    document.getElementById("regionKicker").textContent = `已选地区 / ${projects.length} 项技艺`;
    document.getElementById("closeDetail").textContent = "清除地区筛选 ×";
    const materials = DATA.materials.map(m => ({ ...m, count: projects.filter(p => p.materials.includes(m.id)).length })).filter(m => m.count).sort((a, b) => b.count - a.count);
    els.regionLead.textContent = projects.length
      ? `地图已聚焦${shortProvince(name)}：${projects.length} 项技艺、${materials.length} 类材料、${new Set(projects.map(p => p.techniqueCategory)).size} 类工艺。选择下方技艺，查看器物与工序。`
      : "此地区与当前条件没有交集。移除材料、搜索或时间条件可继续浏览。";
    els.regionMaterials.replaceChildren();
    materials.forEach(m => {
      const button = document.createElement("button");
      button.type = "button";
      button.style.setProperty("--m", materialColor(m.id));
      button.innerHTML = `<i></i><span>${m.name}</span><b>${m.count}</b>`;
      button.addEventListener("click", () => { state.material = state.material === m.id ? null : m.id; state.project = null; updateView(); });
      els.regionMaterials.appendChild(button);
    });
    els.regionProjects.replaceChildren();
    if (!projects.length) els.regionProjects.innerHTML = '<p class="stats-empty">暂无匹配技艺，可点击上方“返回全国地区”。</p>';
    projects.forEach((p, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<i>${String(index + 1).padStart(2, "0")}</i><span><b>${p.name}</b><small>${p.city || p.province} · ${p.techniqueCategory}</small></span>`;
      button.addEventListener("click", () => selectProject(p.id));
      els.regionProjects.appendChild(button);
    });
  }

  function visitNext(type) {
    const current = projectById.get(state.project);
    if (!current) return;
    const candidates = DATA.projects.filter(p => {
      if (type === "region") return p.province === current.province && p.id !== current.id && matchesWithoutProvince(p);
      return p.materials.some(id => current.materials.includes(id)) && p.id !== current.id && periodMatch(p, state.period);
    });
    if (!candidates.length) return;
    const ordered = [current, ...candidates];
    const next = ordered[(ordered.findIndex(p => p.id === current.id) + 1) % ordered.length] || candidates[0];
    state.project = next.id;
    state.province = type === "region" ? current.province : next.province;
    openDetail(next);
    updateView(false);
  }

  function openDetail(p) {
    state.person = null;
    document.getElementById("personContent").hidden = true;
    document.getElementById("relationFocus").hidden = true;
    markRelationSelection(p);
    document.getElementById("closeDetail").textContent = state.province ? "← 返回地区清单" : "收起此艺";
    els.detailSheet.classList.add("has-content");
    els.detailSheet.classList.remove("has-region");
    els.sheetEmpty.hidden = true;
    els.regionContent.hidden = true;
    els.sheetContent.hidden = false;
    els.detailPlace.textContent = `${p.province} · ${p.city || "多地传承"} · ${p.family}`;
    els.detailName.textContent = p.name;
    els.detailTags.replaceChildren();
    [...p.materials.map(id => materialById.get(id).name), p.techniqueCategory, p.flourishPeriod].filter(Boolean).forEach(label => {
      const span = document.createElement("span");
      span.textContent = label;
      els.detailTags.appendChild(span);
    });

    const story = enrichment.stories[p.id];
    els.detailIntro.textContent = story?.intro ||
      `${p.name}以${p.rawMaterial || p.materials.map(id => materialById.get(id).name).join("、")}为材料；资料记录的关键技法包括${p.techniques.slice(0, 4).join("、")}，相关用途或呈现场景包括${p.uses.slice(0, 3).join("、")}。`;
    els.detailContext.textContent = story?.context ||
      `传承地域：${p.province}${p.city ? " · " + p.city : ""}。资料记载的起源或形成线索为“${p.originPeriod || "资料待补"}”，兴盛或延续阶段为“${p.flourishPeriod || "资料待补"}”。`;
    els.detailFlow.textContent = `原料：${p.rawMaterial || "未记录"} ／ 中间形态：${p.intermediate || "未记录"} ／ 技法：${p.techniques.slice(0, 3).join("、")} ／ 用途／场景：${p.uses.slice(0, 3).join("、")}`;
    const links = document.getElementById("relationLinks");
    links.replaceChildren();
    [["material", p.materials], ["technique", p.techniques], ["use", p.uses]].forEach(([kind, keys]) => {
      const group = document.createElement("div"), heading = document.createElement("small");
      heading.textContent = `${relationKind(kind)} · 点击细读`; group.appendChild(heading);
      keys.forEach(key => {
        const label = kind === "material" ? materialById.get(key).name : key;
        const button = document.createElement("button"); button.type = "button"; button.textContent = label;
        button.dataset.relationKind = kind; button.dataset.relationKey = key; button.setAttribute("aria-controls", "relationFocus");
        button.setAttribute("aria-pressed", "false"); button.addEventListener("click", () => openRelation(p, { kind, key, label })); group.appendChild(button);
      });
      links.appendChild(group);
    });

    const photos = relatedPhotos(p);
    const lead = photos.find(item => item.attached && item.photo.id === state.photo) || photos.find(item => item.attached);
    els.photoStatus.textContent = lead
      ? photoType(lead.photo) === "category_reference"
        ? "下图仅供材料、器型或同类工艺观察，并非本项目作品；请以图注说明为准。"
        : `${photoBadge(lead.photo)}：可观察相关工艺，但不能据此认定由本项目保护单位制作。`
      : "暂无可核验的本项图像；下方仅展示同材料且同工艺类别的参照。";
    els.workFigure.hidden = !lead;
    if (lead) {
      els.workImage.src = lead.photo.file;
      els.workImage.alt = lead.photo.title;
      els.workBadge.textContent = photoBadge(lead.photo);
      els.workTitle.textContent = lead.photo.title;
      els.workRelation.textContent = lead.photo.relation;
      els.workCredit.href = photoUrl(lead.photo);
      els.workCredit.textContent = `${lead.photo.credit} · ${lead.photo.license} · 图片来源`;
    } else {
      els.workImage.removeAttribute("src");
    }

    els.relatedWorks.replaceChildren();
    const morePhotos = [...photos.filter(item => item.attached && item !== lead), ...photos.filter(item => !item.attached).slice(0, 3)];
    document.querySelector("#relatedWorksSection h3 small").textContent = "项目关联图与同材同工艺类参照，关系见图注";
    els.relatedWorksSection.hidden = !morePhotos.length;
    morePhotos.forEach(item => {
      const card = document.createElement("a");
      card.className = "related-work";
      card.href = photoUrl(item.photo);
      card.target = "_blank";
      card.rel = "noreferrer";
      const img = document.createElement("img");
      img.src = item.photo.file;
      img.alt = item.photo.title;
      img.loading = "lazy";
      card.title = `${item.photo.relation}｜${item.photo.credit} · ${item.photo.license}`;
      const text = document.createElement("span");
      text.textContent = item.attached
        ? `${photoBadge(item.photo)} · ${item.photo.title}`
        : `同材同工艺类参照 · ${item.sourceProject.name}：${item.photo.title}`;
      card.append(img, text);
      els.relatedWorks.appendChild(card);
    });

    const projectColors = enrichment.projectColors.filter(item => item.projectId === p.id && item.role === "来源图像观察色");
    const materialPalette = colorData.materialPalettes.filter(item => p.materials.includes(item.materialId)).flatMap(item => item.colors.map(color => ({ ...color, role: "材料／工艺常见色" })));
    const colors = [...materialPalette, ...projectColors].slice(0, 14);
    document.querySelector("#colorSection h3 small").textContent = "材料工艺色＋来源图像像素提取；均非科学测色";
    els.colorList.replaceChildren();
    colors.forEach(item => {
      const row = document.createElement("div");
      row.className = "color-row";
      const swatch = document.createElement("i");
      swatch.style.background = item.hex;
      const label = document.createElement("span");
      label.textContent = item.name;
      const value = document.createElement("code");
      value.textContent = item.hex.toUpperCase();
      row.append(swatch, label, value);
      els.colorList.appendChild(row);
    });

    els.processList.replaceChildren();
    const processHeading = els.processList.previousElementSibling;
    processHeading.textContent = p.process.length ? "工序一览" : "关键技法";
    const process = p.process.length ? p.process : p.techniques.map(action => ({ action, description: "资料记录的技法，未按工序排序" }));
    process.slice(0, 10).forEach(step => {
      const li = document.createElement("li");
      const title = document.createElement("b");
      title.textContent = step.action;
      li.append(title, document.createTextNode(` · ${step.description || step.stage || ""}`));
      els.processList.appendChild(li);
    });

    els.factGrid.replaceChildren();
    els.factSection.hidden = !p.facts.length;
    p.facts.slice(0, 6).forEach(fact => {
      const card = document.createElement("div");
      card.className = "fact-card";
      const value = document.createElement("b");
      value.textContent = `${fact.value}${fact.unit || ""}`;
      const name = document.createElement("span");
      name.textContent = fact.name;
      card.append(value, name);
      els.factGrid.appendChild(card);
    });
    els.sourceLink.href = p.sourceUrl || "#";
    els.sourceLink.textContent = `查看${p.sourceName || "项目资料"}`;
  }

  function closeDetail(update = true) {
    state.person = null;
    document.getElementById("personContent").hidden = true;
    peopleAtlas?.clearSelection();
    state.project = null;
    els.detailSheet.classList.remove("has-content", "has-region");
    els.sheetEmpty.hidden = state.view !== "people" && Boolean(state.province);
    els.regionContent.hidden = state.view === "people" || !state.province;
    els.sheetContent.hidden = true;
    clearFlower();
    if (state.view === "people" || !state.province) setPanel("detail", false);
    if (update) updateView(false);
  }

  let lastMaterial = null, revision = 0, lastSignature = '';
  function updateView(refreshDetail = true) {
    if (state.material !== lastMaterial) {
      state.materials = state.material ? [state.material] : [];
      state.topK = null; state.highlight = null; state.selectedPoint = null;
      lastMaterial = state.material;
    }
    const personProjects = state.view === "people" ? peopleAtlas?.update(matches) : null;
    const hasFilter = Boolean(state.materials.length || state.technique || state.use || state.period || state.province || state.query);
    const matchingProjects = DATA.projects.filter(p => matches(p) && (!personProjects || personProjects.has(p.id)));
    els.visibleCount.textContent = matchingProjects.length;
    document.querySelectorAll("[data-select-all]").forEach(button => {
      button.setAttribute("aria-pressed", String(!state[button.dataset.selectAll]));
    });
    renderSearchResults(matchingProjects);

    document.querySelectorAll(".material-filter").forEach(button => button.classList.toggle("active", state.materials.includes(button.dataset.id)));
    document.querySelectorAll(".technique-filter").forEach(button => button.classList.toggle("active", button.dataset.name === state.technique));
    document.querySelectorAll(".use-filter").forEach(button => button.classList.toggle("active", button.dataset.name === state.use));
    document.querySelectorAll('.filter-chip').forEach(button=>button.setAttribute('aria-pressed',String(button.classList.contains('active'))));
    const eraIndex = state.period ? DATA.periods.findIndex(period => period.name === state.period) + 1 : 0;
    if(window.AtlasMotion)AtlasMotion.era(els.eraSlider,eraIndex,DATA.periods.length,eraDirect);
    else {els.eraSlider.value=String(eraIndex);els.eraSlider.style.setProperty("--era-progress", `${eraIndex / DATA.periods.length * 100}%`);}
    els.eraSlider.setAttribute("aria-label", `技艺历时累积：${state.period || "全时期"}`);
    let eraLabel = state.period ? `推进至 ${state.period} · ${DATA.periods[eraIndex - 1].range}` : "全时期";
    if (state.period && state.periodMode !== 'cumulative') {
      eraLabel = state.periodMode === 'exact' ? `起源于 ${state.period}` : `起源于 ${state.periodFrom}至${state.period}`;
      els.eraSlider.setAttribute('aria-label',eraLabel);
    }
    let narrative = state.period
      ? `截至${state.period}，资料中已有 ${matchingProjects.length} 项技艺进入时间视野`
      : "拖动或播放，观察技艺在山河中的累积出现";
    if (state.period && state.periodMode !== 'cumulative') narrative = `起源时代${state.periodMode === 'range' ? state.periodFrom+'至' : '为'}${state.period}：${matchingProjects.length} 项收录技艺`;
    if(window.AtlasMotion){AtlasMotion.text(els.eraCurrent,eraLabel);AtlasMotion.text(els.timelineNarrative,narrative);}else{els.eraCurrent.textContent=eraLabel;els.timelineNarrative.textContent=narrative;}
    const scoped = DATA.projects.filter(matches);
    const periodCounts = DATA.periods.map((_,i) => scoped.filter(p => projectStartIndex(p) === i).length);
    [...els.timelineBars.children].forEach((bar,i) => {
      bar.style.setProperty('--bar', `${Math.max(4,periodCounts[i]/Math.max(1,...periodCounts)*100)}%`);
      bar.title = `${DATA.periods[i].name}：${periodCounts[i]} 项当前筛选技艺的起源线索`;
    });
    [...els.eraTicks.children].forEach((tick, index) => tick.classList.toggle("active", index === eraIndex));
    [...els.timelineBars.children].forEach((bar, index) => bar.classList.toggle("active", eraIndex > 0 && index < eraIndex));
    [...els.timelineBars.children].forEach((bar,index) => bar.classList.toggle('nlvi-era-highlight',Boolean(state.highlight?.periods.includes(DATA.periods[index].name))));

    projectElements.forEach((node, id) => {
      const p = projectById.get(id);
      const isMatch = matches(p);
      const selected = state.project === id;
      node.classList.toggle("dimmed", hasFilter && !isMatch && !selected);
      node.classList.toggle("match", hasFilter && isMatch);
      node.classList.toggle("selected", selected);
      const highlight = state.highlight;
      node.classList.toggle('nlvi-object-highlight',Boolean(highlight && isMatch && (!highlight.material || p.materials.includes(highlight.material)) && (!highlight.periods.length || highlight.periods.includes(DATA.periods[projectStartIndex(p)]?.name))));
    });

    updateGallery();
    renderOrbitOverview(matchingProjects);

    relationRecords.forEach(record => {
      const visibleLayer = state.layers[record.type];
      const bothMatch = matches(record.a) && matches(record.b);
      const incident = state.project && (record.a.id === state.project || record.b.id === state.project);
      const selectedKey = record.type === "material" && state.material && record.key !== state.material;
      let opacity = record.type === "material" ? .2 : record.type === "technique" ? .15 : .11;
      let width = record.type === "material" ? 1.1 : .85;
      if (hasFilter) { opacity = bothMatch ? .55 : .012; width = bothMatch ? 1.7 : .7; }
      if (state.project) { opacity = incident ? .82 : .014; width = incident ? 2.5 : .65; }
      if (selectedKey) opacity *= .08;
      record.element.style.opacity = visibleLayer ? opacity : 0;
      record.element.style.strokeWidth = width;
    });

    provinceElements.forEach((node, name) => {
      node.classList.toggle("active", state.province === name);
      node.classList.toggle("dimmed", Boolean(state.province && state.province !== name));
    });
    document.querySelectorAll(".density-halo").forEach(node => {
      const relevant = !state.province || node.dataset.province === state.province;
      node.style.opacity = relevant ? ".04" : ".006";
    });

    const storyParts = [];
    if (state.province) storyParts.push(shortProvince(state.province));
    if (state.materials.length) storyParts.push(state.materials.map(id => materialById.get(id).name).join('、'));
    if (state.technique) storyParts.push(state.technique);
    if (state.use) storyParts.push(state.use);
    if (state.period) storyParts.push(state.period);
    if (state.query) storyParts.push(`检索：${els.searchInput.value.trim()}`);
    els.activeStory.textContent = storyParts.length ? storyParts.join(" · ") : "全国 · 百工并观";
    els.activeHint.textContent = state.project
      ? "点击周围的材料、技法或用途节点，继续细读关联信息"
      : hasFilter ? `高亮 ${matchingProjects.length} 项技艺，点击图像或节点继续阅读`
      : state.view === "map" ? "材料色块、同材、相同技法与相同用途场景，构成山河间的代表关联"
      : state.view === "grid" ? "图像按首项材料排列；相同筛选在三种图式中同步" : "材料类别色、图像与已记录的材料关系在同一圆环中展开";

    renderFlower(state.project ? projectById.get(state.project) : null);
    if (state.view !== "people") {
      if (!state.project && state.province) openRegion(state.province, matchingProjects);
      else if (refreshDetail && !state.project) closeDetail(false);
    }
    const signature = JSON.stringify([state.materials,state.technique,state.use,state.period,state.periodFrom,state.periodMode,state.province,state.query,state.view,state.project,state.analysisView,state.metric,state.sort,state.topK,state.highlight,state.selectedPoint,state.selectedMaterial]);
    if (signature !== lastSignature) { revision++; lastSignature = signature; document.dispatchEvent(new Event('atlas-state-changed')); }
  }

  function resetAll() {
    stopTimeline();
    Object.assign(state, window.AtlasQuery.defaults(), {selectedPoint:null, selectedMaterial:null});
    lastMaterial = null;
    document.dispatchEvent(new Event('atlas-context-reset'));
    peopleAtlas?.resetFilters();
    state.material = null;
    state.technique = null;
    state.use = null;
    state.period = null;
    state.province = null;
    state.project = null;
    state.query = "";
    els.searchInput.value = "";
    state.layers = { material: true, technique: true, use: true };
    document.querySelectorAll("[data-layer]").forEach(input => { input.checked = true; });
    closeDetail(false);
    updateView(false);
  }

  function showTooltip(event, html) {
    els.tooltip.innerHTML = html;
    els.tooltip.hidden = false;
    moveTooltip(event);
  }
  function moveTooltip(event) {
    if (els.tooltip.hidden) return;
    const left = Math.min(event.clientX + 16, window.innerWidth - 240);
    const top = Math.min(event.clientY + 14, window.innerHeight - 100);
    els.tooltip.style.left = `${left}px`;
    els.tooltip.style.top = `${top}px`;
  }
  function hideTooltip() { els.tooltip.hidden = true; }

  function setupPanZoom() {
    let suppressMapClick = false;
    const applyTransform = () => {
      const content = [els.mapLayer, els.densityLayer, els.relationLayer, els.projectLayer, els.flowerLayer, els.annotationLayer];
      content.forEach(layer => layer.setAttribute("transform", `translate(${state.panX} ${state.panY}) scale(${state.zoom})`));
    };
    els.mapFrame.addEventListener("wheel", event => {
      if (event.target.closest(".map-control")) return;
      event.preventDefault();
      state.zoom = Math.max(.82, Math.min(2.2, state.zoom + (event.deltaY > 0 ? -.08 : .08)));
      applyTransform();
    }, { passive: false });
    els.mapFrame.addEventListener("pointerdown", event => {
      suppressMapClick = false;
      if (event.target.closest(".project-node, .flower-node, .province-shape, .map-control, button, a")) return;
      dragStart = { x: event.clientX, y: event.clientY, panX: state.panX, panY: state.panY };
      els.mapFrame.classList.add("dragging");
      els.mapFrame.setPointerCapture(event.pointerId);
    });
    els.mapFrame.addEventListener("pointermove", event => {
      if (!dragStart) return;
      if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) <= 5 && !suppressMapClick) return;
      suppressMapClick = true;
      const scale = els.svg.viewBox.baseVal.width / els.mapFrame.clientWidth;
      state.panX = dragStart.panX + (event.clientX - dragStart.x) * scale;
      state.panY = dragStart.panY + (event.clientY - dragStart.y) * scale;
      applyTransform();
    });
    const stopDrag = event => {
      dragStart = null; els.mapFrame.classList.remove("dragging");
      if (els.mapFrame.hasPointerCapture(event.pointerId)) els.mapFrame.releasePointerCapture(event.pointerId);
    };
    els.mapFrame.addEventListener("pointerup", stopDrag);
    els.mapFrame.addEventListener("pointercancel", stopDrag);
    els.mapFrame.addEventListener("click", event => {
      if (suppressMapClick) { suppressMapClick = false; return; }
      if (event.target.closest(".project-node, .flower-node, .province-shape, .map-control, button, a")) return;
      hideTooltip();
      resetAll();
    });
  }

  let handScaleBase = null;
  const handMapTransform = () => [els.mapLayer,els.densityLayer,els.relationLayer,els.projectLayer,els.flowerLayer,els.annotationLayer].forEach(layer=>layer.setAttribute('transform',`translate(${state.panX} ${state.panY}) scale(${state.zoom})`));
  window.AtlasHandControls = {
    begin(){state.galleryLocked=true;els.galleryScene.classList.add('locked');updateGalleryControls();document.getElementById('galleryGesture').textContent='摄像头手势 · 捏合旋转 · 双手缩放 · 握拳聚拢 / 张掌散开';},
    end(){updateGalleryControls();document.getElementById('galleryGesture').textContent='视角已锁定 · 鼠标拖拽仍可调整 · 点击“继续鼠标查看”解锁';},
    rotate(dx,dy){this.begin();state.galleryRotY+=dx*.24;state.galleryRotX=Math.max(-65,Math.min(65,state.galleryRotX-dy*.18));applyGalleryTransform();},
    pan(dx,dy){const ratio=els.svg.viewBox.baseVal.width/els.mapFrame.clientWidth;state.panX+=dx*ratio;state.panY+=dy*ratio;handMapTransform();},
    scale(input){
      if(input.phase==='start')handScaleBase={view:state.view,depth:state.galleryDepth,zoom:state.zoom};
      if(input.phase==='move'&&handScaleBase){
        if(state.view==='grid'){this.begin();state.galleryDepth=Math.max(-320,Math.min(260,handScaleBase.depth+Math.log(input.ratio)*360));applyGalleryTransform();}
        if(state.view==='map'){state.zoom=Math.max(.82,Math.min(2.2,handScaleBase.zoom*input.ratio));handMapTransform();}
        if(state.view==='spectrum')document.getElementById('spectrumCloud').style.setProperty('--hand-cloud-scale',Math.max(.7,Math.min(1.5,input.ratio)));
      }
      if(input.phase==='end')handScaleBase=null;
    },
    gather(value){if(state.view!=='grid'||state.galleryGathered===value)return;state.galleryGathered=value;updateGalleryControls();animateGallery(value?0:1);}
  };
  async function init() {
    setupPanels();
    const sizeMap = () => els.svg.setAttribute("viewBox", innerWidth <= 700 ? "135 55 1300 850" : "0 0 1600 930");
    sizeMap();
    window.addEventListener("resize", sizeMap);
    buildControls();
    setupPanZoom();
    setupGallery3d();
    try {
      const [response, enrichmentResponse, colorResponse] = await Promise.all([fetch("china-provinces.json"), fetch("enrichment.json"), fetch("color-data.json")]);
      if (!response.ok) throw new Error(`地图载入失败：${response.status}`);
      const geo = await response.json();
      if (enrichmentResponse.ok) enrichment = await enrichmentResponse.json();
      if (colorResponse.ok) colorData = await colorResponse.json();
      await buildObservedColorNetwork();
      window.AtlasQuery.attachSearch(DATA,window.CRAFT_PEOPLE,enrichment);
      renderMap(geo);
      calculatePositions();
      renderDensity();
      renderRelations();
      renderProjects();
      renderGallery();
      peopleAtlas = window.PeopleAtlas.create({ host: document.getElementById("peopleFrame"), data: window.CRAFT_PEOPLE,
        detail: document.getElementById("personContent"), filterHost: document.getElementById("peopleFilterGroup"),
        projects: DATA.projects, onClear: resetAll, getQuery: () => state.query, getCraft: () => state.technique,
        setCraft(value) { state.technique = value; updateView(false); }, onFilter() { updateView(false); },
        onSelect(person) {
          state.person = person?.id || null;
          document.getElementById("personContent").hidden = !person;
          els.sheetContent.hidden = true; els.regionContent.hidden = true; els.sheetEmpty.hidden = Boolean(person);
          els.detailSheet.classList.toggle("has-content", Boolean(person)); els.detailSheet.classList.remove("has-region");
          if (person) {
            state.project = null; clearFlower();
            document.getElementById("closeDetail").textContent = "收起此人 ×";
            revealDetail(); document.getElementById("detailScroll").scrollTop = 0;
          } else setPanel("detail", false);
        },
        onProject(id) { setView("map"); state.project = null; selectProject(id); }
      });
      const params=new URLSearchParams(location.search);
      if(materialById.has(params.get('material')))state.material=params.get('material');
      if(techniqueCategories.includes(params.get('technique')))state.technique=params.get('technique');
      if(useGroups.includes(params.get('use')))state.use=params.get('use');
      updateView();
      setView(state.view);
      const requestedProject = new URLSearchParams(location.search).get("project");
      if (projectById.has(requestedProject)) selectProject(requestedProject);
    } catch (error) {
      console.error(error);
      els.activeStory.textContent = "地图数据未能展开";
      els.activeHint.textContent = "请确认通过本地服务器访问此页面";
    } finally {
      setTimeout(() => els.loadingVeil.classList.add("done"), 350);
    }
  }

  const snapshot = () => {
    const copy = Object.fromEntries(Object.keys(window.AtlasQuery.defaults()).map(k => [k,state[k]]));
    const relation = document.getElementById('relationFocus');
    return structuredClone({ ...copy, material:state.material, view:state.view, project:state.project, revision,
      selection:{ material:state.selectedPoint?.material || (!relation.hidden && relation.dataset.kind === 'material' ? relation.dataset.key : null) || state.selectedMaterial || state.material,
        period:state.selectedPoint?.period || state.period, project:state.project } });
  };
  window.AtlasNLVI = {
    snapshot,
    rows:() => window.AtlasQuery.rows(DATA,{...state,material:null}).map(row => ({...row,color:materialColor(row.id)})),
    colors:() => DATA.materials.map(m => ({material:m.id,name:m.name,hex:materialColor(m.id),role:'材料类别编码'})),
    visualRegistry() {
      const entries=new Map();
      relationRecords.filter(r=>state.layers[r.type]&&Number(r.element.style.opacity)>.05).forEach(r=>{
        const key=r.type+':'+r.key;
        if(!entries.has(key))entries.set(key,{kind:'relation',relation:r.type,key:r.key,
          material:r.type==='material'?r.key:null,name:r.type==='material'?materialById.get(r.key)?.name:r.key,
          hex:r.element.getAttribute('stroke'),meaning:'地图项目间的关联连线；无数值纵轴，不是历史趋势曲线'});
      });
      return [...this.colors().map(c=>({...c,kind:'category'})),...entries.values()];
    },
    apply(result) {
      if (!result.applied) return;
      stopTimeline();
      if (result.reset) { resetAll(); setView('map'); return; }
      const next = result.state;
      setView(['map','grid','spectrum','people'].includes(result.view) ? result.view : 'map');
      Object.keys(window.AtlasQuery.defaults()).forEach(k => { state[k] = structuredClone(next[k]); });
      state.material = state.materials.length === 1 ? state.materials[0] : null;
      lastMaterial = state.material; state.selectedPoint = null; state.selectedMaterial = null;
      state.project = null; closeDetail(false); els.searchInput.value = state.query;
      if (state.analysisView) { setPanel('composition',false); setPanel('detail',false); }
      updateView();
      if (result.selectedProject) selectProject(result.selectedProject);
    },
    restore(saved) {
      this.apply({applied:true,state:saved,view:saved.analysisView || saved.view, selectedProject:saved.project});
    },
    choose(material,period) {
      state.selectedPoint = {material,period};
      state.highlight = {material,periods:period ? [period] : []};
      updateView(false);
    },
    closeAnalysis() { state.analysisView = null; state.highlight = null; updateView(false); },
    reset() { resetAll(); setView('map'); }
  };
  init();
})();
