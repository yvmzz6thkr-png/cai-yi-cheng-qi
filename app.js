(function () {
  const data = window.MATERIAL_DATA;
  const state = {
    materialId: data.materials[0]?.id || null,
    projectId: null,
    view: "relation",
    query: "",
  };

  const els = {
    materialList: document.getElementById("material-list"),
    materialSummary: document.getElementById("material-summary"),
    mainViz: document.getElementById("main-viz"),
    empty: document.getElementById("viz-empty"),
    tooltip: document.getElementById("tooltip"),
    detail: document.getElementById("detail-content"),
    search: document.getElementById("search-input"),
    activePath: document.getElementById("active-path"),
    legend: document.getElementById("legend"),
    title: document.getElementById("view-title"),
    hint: document.getElementById("view-hint"),
  };

  const materialMap = new Map(data.materials.map((item) => [item.id, item]));
  const projectMap = new Map(data.projects.map((item) => [item.id, item]));
  const svgNS = "http://www.w3.org/2000/svg";

  document.getElementById("stat-materials").textContent = data.meta.materialCount;
  document.getElementById("stat-projects").textContent = data.meta.projectCount;
  document.getElementById("stat-relations").textContent = Number(data.meta.relationCount).toLocaleString("zh-CN");

  function el(tag, attrs = {}, text = "") {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  }

  function htmlEscape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function shorten(value, max = 12) {
    const text = String(value || "");
    return text.length > max ? `${text.slice(0, max)}…` : text;
  }

  function currentMaterial() {
    return materialMap.get(state.materialId);
  }

  function matchesProject(project) {
    const query = state.query.trim().toLowerCase();
    if (!query) return true;
    return [
      project.name,
      project.province,
      project.city,
      project.rawMaterial,
      project.techniqueCategory,
      ...project.techniques,
      ...project.uses,
    ].join(" ").toLowerCase().includes(query);
  }

  function currentProjects() {
    const material = currentMaterial();
    if (!material) return [];
    return material.projectIds
      .map((id) => projectMap.get(id))
      .filter(Boolean)
      .filter(matchesProject)
      .sort((a, b) => b.edgeCount - a.edgeCount || a.id.localeCompare(b.id));
  }

  function setMaterial(id) {
    state.materialId = id;
    const projects = materialMap.get(id)?.projectIds.map((pid) => projectMap.get(pid)).filter(Boolean) || [];
    state.projectId = projects[0]?.id || null;
    state.query = "";
    els.search.value = "";
    render();
  }

  function setProject(id) {
    state.projectId = id;
    renderDetail();
    if (state.view === "relation") renderRelation();
    updatePath();
  }

  function setView(view) {
    if (!["relation", "timeline", "region"].includes(view)) throw new Error("未知视图");
    state.view = view;
    document.querySelectorAll(".view-tab").forEach((item) => {
      const active = item.dataset.view === view;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderViz();
  }

  function renderMaterialRail() {
    els.materialList.innerHTML = "";
    data.materials.forEach((material) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `material-card${state.materialId === material.id ? " active" : ""}`;
      button.style.setProperty("--material-color", material.color);
      button.setAttribute("role", "listitem");
      button.setAttribute("aria-pressed", state.materialId === material.id ? "true" : "false");
      button.setAttribute("aria-label", `${material.name}，${material.projectCount}个项目`);
      button.innerHTML = `
        <span class="material-name">${htmlEscape(material.name)}</span>
        <span class="material-category">${htmlEscape(material.category)}</span>
        <span class="material-count">${material.projectCount} 个项目</span>
      `;
      button.addEventListener("click", () => setMaterial(material.id));
      els.materialList.appendChild(button);
    });

    const material = currentMaterial();
    if (material) {
      els.materialSummary.textContent = `${material.origin} · ${material.property} · 可转化为${material.intermediate}`;
    }
  }

  function clearSvg() {
    while (els.mainViz.lastChild) els.mainViz.removeChild(els.mainViz.lastChild);
  }

  function addGuide(x, label) {
    els.mainViz.appendChild(el("line", { x1: x, y1: 56, x2: x, y2: 570, class: "guide-line" }));
    els.mainViz.appendChild(el("text", { x, y: 35, class: "column-label", "text-anchor": "middle" }, label));
  }

  function curve(x1, y1, x2, y2) {
    const delta = Math.max(50, (x2 - x1) * 0.45);
    return `M ${x1} ${y1} C ${x1 + delta} ${y1}, ${x2 - delta} ${y2}, ${x2} ${y2}`;
  }

  function distribute(count, top = 82, bottom = 548) {
    if (count <= 1) return [(top + bottom) / 2];
    const gap = (bottom - top) / (count - 1);
    return Array.from({ length: count }, (_, index) => top + index * gap);
  }

  function addTooltip(target, content) {
    target.addEventListener("pointerenter", (event) => {
      els.tooltip.innerHTML = content;
      els.tooltip.hidden = false;
      moveTooltip(event);
    });
    target.addEventListener("pointermove", moveTooltip);
    target.addEventListener("pointerleave", () => { els.tooltip.hidden = true; });
  }

  function moveTooltip(event) {
    const pad = 14;
    const width = 260;
    const x = Math.min(window.innerWidth - width - pad, event.clientX + pad);
    const y = Math.min(window.innerHeight - 120, event.clientY + pad);
    els.tooltip.style.left = `${Math.max(pad, x)}px`;
    els.tooltip.style.top = `${Math.max(pad, y)}px`;
  }

  function addProjectInteraction(group, project) {
    group.setAttribute("role", "button");
    group.setAttribute("tabindex", "0");
    group.setAttribute("aria-label", `查看${project.name}`);
    group.addEventListener("click", () => setProject(project.id));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setProject(project.id);
      }
    });
    group.addEventListener("pointerenter", () => highlightProject(project.id));
    group.addEventListener("pointerleave", () => highlightProject(state.projectId));
    addTooltip(group, `<strong>${htmlEscape(project.name)}</strong><br>${htmlEscape(project.province)} · ${htmlEscape(project.techniqueCategory)}<br>${project.process.length}步工序 · ${project.facts.length}条量化事实`);
  }

  function highlightProject(projectId) {
    document.querySelectorAll(".relation-edge").forEach((edge) => {
      const match = edge.dataset.project === projectId;
      edge.classList.toggle("focused", match);
      edge.classList.toggle("muted", Boolean(projectId) && !match);
    });
    document.querySelectorAll(".project-node").forEach((node) => {
      node.style.opacity = !projectId || node.dataset.project === projectId ? "1" : "0.35";
    });
  }

  function renderRelation() {
    clearSvg();
    const material = currentMaterial();
    const allProjects = currentProjects();
    const projects = allProjects.slice(0, 9);
    els.empty.hidden = projects.length > 0;
    if (!projects.length) return;

    addGuide(110, "材料");
    addGuide(355, "工艺项目");
    addGuide(675, "核心技法");
    addGuide(900, "主要用途");

    const projectY = distribute(projects.length, 92, 542);
    const techniqueCounts = new Map();
    const useCounts = new Map();
    projects.forEach((project) => {
      project.techniques.forEach((name) => techniqueCounts.set(name, (techniqueCounts.get(name) || 0) + 1));
      project.uses.forEach((name) => useCounts.set(name, (useCounts.get(name) || 0) + 1));
    });
    const techniques = [...techniqueCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name]) => name);
    const uses = [...useCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([name]) => name);
    const techniqueY = distribute(techniques.length, 90, 545);
    const useY = distribute(uses.length, 100, 535);
    const techniquePos = new Map(techniques.map((name, index) => [name, techniqueY[index]]));
    const usePos = new Map(uses.map((name, index) => [name, useY[index]]));

    const edgeLayer = el("g", { "aria-hidden": "true" });
    projects.forEach((project, index) => {
      const py = projectY[index];
      const base = el("path", {
        d: curve(154, 310, 246, py),
        class: "relation-edge",
        stroke: material.color,
        "stroke-width": 1.8,
        opacity: 0.48,
      });
      base.dataset.project = project.id;
      edgeLayer.appendChild(base);
      project.techniques.forEach((name) => {
        if (!techniquePos.has(name)) return;
        const edge = el("path", {
          d: curve(463, py, 615, techniquePos.get(name)),
          class: "relation-edge",
          stroke: "#72a79e",
          "stroke-width": 1.35,
          opacity: 0.34,
        });
        edge.dataset.project = project.id;
        edgeLayer.appendChild(edge);
      });
      project.uses.forEach((name) => {
        if (!usePos.has(name)) return;
        const edge = el("path", {
          d: curve(463, py, 848, usePos.get(name)),
          class: "relation-edge",
          stroke: "#bc8a5b",
          "stroke-width": 1.1,
          opacity: 0.24,
        });
        edge.dataset.project = project.id;
        edgeLayer.appendChild(edge);
      });
    });
    els.mainViz.appendChild(edgeLayer);

    const materialGroup = el("g", { class: "node-group" });
    materialGroup.appendChild(el("circle", { cx: 110, cy: 310, r: 46, class: "node-shape", fill: `${material.color}22`, stroke: material.color, "stroke-width": 2 }));
    materialGroup.appendChild(el("circle", { cx: 110, cy: 310, r: 33, fill: `${material.color}16`, stroke: `${material.color}66` }));
    materialGroup.appendChild(el("text", { x: 110, y: 306, class: "node-label", "text-anchor": "middle", style: "font-size:18px;font-family:STKaiti,KaiTi,serif" }, material.name));
    materialGroup.appendChild(el("text", { x: 110, y: 327, class: "node-sub", "text-anchor": "middle" }, `${material.projectCount} 项`));
    addTooltip(materialGroup, `<strong>${htmlEscape(material.name)}</strong><br>${htmlEscape(material.origin)}<br>${htmlEscape(material.property)}`);
    els.mainViz.appendChild(materialGroup);

    projects.forEach((project, index) => {
      const py = projectY[index];
      const selected = project.id === state.projectId;
      const group = el("g", { class: `node-group project-node${selected ? " selected" : ""}` });
      group.dataset.project = project.id;
      group.appendChild(el("rect", { x: 246, y: py - 24, width: 217, height: 48, rx: 6, class: "node-shape", fill: selected ? "#233833" : "#132725", stroke: selected ? "#e3b04b" : "rgba(235,224,193,.18)" }));
      group.appendChild(el("text", { x: 259, y: py - 3, class: "node-label" }, shorten(project.name, 15)));
      group.appendChild(el("text", { x: 259, y: py + 14, class: "node-sub" }, `${project.province} · ${project.techniqueCategory}`));
      const badgeColor = project.process.length ? material.color : "#65716a";
      group.appendChild(el("circle", { cx: 445, cy: py, r: 7, fill: badgeColor, opacity: project.process.length ? 0.92 : 0.38 }));
      addProjectInteraction(group, project);
      els.mainViz.appendChild(group);
    });

    techniques.forEach((name, index) => {
      const y = techniqueY[index];
      const count = techniqueCounts.get(name);
      const group = el("g", { class: "node-group" });
      group.appendChild(el("rect", { x: 615, y: y - 17, width: 120, height: 34, rx: 17, class: "node-shape", fill: "#17322f", stroke: "rgba(112,178,168,.48)" }));
      group.appendChild(el("text", { x: 675, y: y + 4, class: "node-label", "text-anchor": "middle" }, shorten(name, 7)));
      addTooltip(group, `<strong>${htmlEscape(name)}</strong><br>连接 ${count} 个当前项目`);
      els.mainViz.appendChild(group);
    });

    uses.forEach((name, index) => {
      const y = useY[index];
      const count = useCounts.get(name);
      const group = el("g", { class: "node-group" });
      group.appendChild(el("rect", { x: 848, y: y - 17, width: 104, height: 34, rx: 4, class: "node-shape", fill: "#302820", stroke: "rgba(227,176,75,.38)" }));
      group.appendChild(el("text", { x: 900, y: y + 4, class: "node-label", "text-anchor": "middle" }, shorten(name, 6)));
      addTooltip(group, `<strong>${htmlEscape(name)}</strong><br>连接 ${count} 个当前项目`);
      els.mainViz.appendChild(group);
    });

    if (allProjects.length > projects.length) {
      els.mainViz.appendChild(el("text", { x: 355, y: 592, class: "node-sub", "text-anchor": "middle" }, `当前展示关系最丰富的 ${projects.length} 项，共 ${allProjects.length} 项`));
    }
    highlightProject(state.projectId);
  }

  function periodIndex(text) {
    const value = String(text || "");
    const aliases = [
      ["先秦", "新石器", "商", "周", "春秋", "战国"],
      ["秦汉", "秦", "汉"],
      ["魏晋南北朝", "魏晋", "南北朝", "东晋"],
      ["隋唐", "隋", "唐"],
      ["五代宋元", "五代", "宋", "元"],
      ["明清", "明", "清"],
      ["近代", "民国"],
      ["现代", "新中国"],
      ["当代"],
    ];
    for (let i = 0; i < aliases.length; i += 1) {
      if (aliases[i].some((name) => value.includes(name))) return Math.min(i, data.periods.length - 1);
    }
    return data.periods.length - 1;
  }

  function renderTimeline() {
    clearSvg();
    const material = currentMaterial();
    const projects = currentProjects();
    els.empty.hidden = projects.length > 0;
    if (!projects.length) return;
    const left = 38;
    const top = 82;
    const width = 924;
    const height = 440;
    const periods = data.periods;
    const band = width / periods.length;
    const stacks = new Array(periods.length).fill(0);

    periods.forEach((period, index) => {
      const x = left + index * band;
      els.mainViz.appendChild(el("rect", { x, y: top, width: band, height, class: "timeline-band" }));
      els.mainViz.appendChild(el("text", { x: x + band / 2, y: 47, class: "column-label", "text-anchor": "middle" }, period.name));
      els.mainViz.appendChild(el("text", { x: x + band / 2, y: 64, class: "node-sub", "text-anchor": "middle" }, period.range.replace("约公元", "").slice(0, 12)));
    });

    const axis = el("path", { d: `M ${left} ${top + height / 2} H ${left + width}`, stroke: "rgba(227,176,75,.34)", "stroke-width": 1.5, fill: "none" });
    els.mainViz.appendChild(axis);

    projects.forEach((project) => {
      const index = periodIndex(`${project.originPeriod} ${project.flourishPeriod}`);
      const slot = stacks[index]++;
      const colX = left + index * band + band / 2;
      const direction = slot % 2 === 0 ? -1 : 1;
      const rank = Math.floor(slot / 2) + 1;
      const y = top + height / 2 + direction * rank * 42;
      const selected = project.id === state.projectId;
      const group = el("g", { class: "node-group" });
      group.appendChild(el("line", { x1: colX, y1: top + height / 2, x2: colX, y2: y, stroke: `${material.color}55`, "stroke-dasharray": "3 4" }));
      group.appendChild(el("circle", { cx: colX, cy: y, r: selected ? 9 : 6.5, class: "timeline-dot", fill: material.color, stroke: selected ? "#f4dfaa" : "#10221f", "stroke-width": selected ? 2.5 : 1.5 }));
      if (selected) {
        group.appendChild(el("text", { x: colX, y: y + (direction < 0 ? -15 : 22), class: "node-label", "text-anchor": "middle" }, shorten(project.name, 10)));
      }
      addProjectInteraction(group, project);
      els.mainViz.appendChild(group);
    });

    els.mainViz.appendChild(el("text", { x: 500, y: 574, class: "node-sub", "text-anchor": "middle" }, "项目位置依据数据库中的起源／形成期与兴盛期文本匹配；年代不明者归入末端待考区"));
  }

  const regionPositions = {
    "西藏自治区": [150, 335], "四川省": [365, 300], "云南省": [360, 445], "贵州省": [485, 372],
    "湖南省": [585, 342], "海南省": [610, 525], "广东省": [665, 430], "福建省": [785, 350],
    "江西省": [680, 315], "浙江省": [805, 265], "江苏省": [742, 190], "安徽省": [645, 230],
    "山西省": [555, 160], "河北省": [645, 125], "北京市": [675, 82], "多地区": [880, 500],
  };

  function renderRegion() {
    clearSvg();
    const material = currentMaterial();
    const projects = currentProjects();
    els.empty.hidden = projects.length > 0;
    if (!projects.length) return;
    const grouped = new Map();
    projects.forEach((project) => {
      const key = project.province || "地域待考";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(project);
    });

    [
      "M120 360 C280 210 420 180 620 105 S835 80 910 185",
      "M125 420 C315 300 470 285 650 190 S845 170 930 270",
      "M180 490 C350 400 530 390 710 300 S870 280 940 360",
    ].forEach((d) => els.mainViz.appendChild(el("path", { d, fill: "none", stroke: "rgba(112,178,168,.10)", "stroke-width": 1, "stroke-dasharray": "4 7" })));
    els.mainViz.appendChild(el("text", { x: 70, y: 58, class: "column-label" }, `${material.name}相关项目的地域分布`));
    els.mainViz.appendChild(el("text", { x: 70, y: 80, class: "node-sub" }, "圆的大小表示当前材料在该省级地域中的项目数量"));

    [...grouped.entries()].forEach(([region, items], index) => {
      const fallback = [160 + (index % 6) * 135, 150 + Math.floor(index / 6) * 150];
      const [x, y] = regionPositions[region] || fallback;
      const radius = 22 + Math.min(items.length, 5) * 7;
      const selectedInside = items.some((item) => item.id === state.projectId);
      const group = el("g", { class: "node-group", role: "button", tabindex: "0" });
      group.appendChild(el("circle", { cx: x, cy: y, r: radius + 7, fill: "none", stroke: selectedInside ? `${material.color}99` : `${material.color}22`, "stroke-width": 1, "stroke-dasharray": "3 5" }));
      group.appendChild(el("circle", { cx: x, cy: y, r: radius, class: "region-ring", fill: `${material.color}${selectedInside ? "55" : "2a"}`, stroke: selectedInside ? material.color : `${material.color}77`, "stroke-width": selectedInside ? 2 : 1.2 }));
      group.appendChild(el("circle", { cx: x + radius * 0.62, cy: y - radius * 0.62, r: 13, fill: material.color }));
      group.appendChild(el("text", { x: x + radius * 0.62, y: y - radius * 0.62 + 4, class: "region-count", "text-anchor": "middle" }, String(items.length)));
      group.appendChild(el("text", { x, y: y + 4, class: "region-label", "text-anchor": "middle" }, region.replace("省", "").replace("自治区", "")));
      const choose = () => setProject(items[0].id);
      group.addEventListener("click", choose);
      group.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") choose(); });
      addTooltip(group, `<strong>${htmlEscape(region)}</strong><br>${items.map((item) => htmlEscape(item.name)).join("、")}`);
      els.mainViz.appendChild(group);
    });
  }

  function renderDetail() {
    const material = currentMaterial();
    let project = projectMap.get(state.projectId);
    if (!project || !material.projectIds.includes(project.id)) {
      project = material.projectIds.map((id) => projectMap.get(id)).find(Boolean);
      state.projectId = project?.id || null;
    }
    if (!project) {
      els.detail.innerHTML = `<p class="missing">当前材料尚未关联项目。</p>`;
      return;
    }

    const process = project.process.length
      ? `<div class="process-list">${project.process.map((step, index) => `
          <button type="button" class="process-step${index === 0 ? " active" : ""}" data-step="${index}">
            <b>${String(step.order).padStart(2, "0")}</b>
            <span>${htmlEscape(step.action)}<small>${htmlEscape(step.stage)}${step.description ? ` · ${htmlEscape(step.description)}` : ""}</small></span>
          </button>`).join("")}</div>`
      : `<p class="missing">数据库暂未收录这个项目的逐步工序，不以空白代替“没有工序”。</p>`;

    const facts = project.facts.length
      ? `<div class="fact-grid">${project.facts.slice(0, 4).map((fact) => `
          <div class="fact-card" title="${htmlEscape(fact.note)}">
            <strong>${htmlEscape(fact.value)}<small> ${htmlEscape(fact.unit)}</small></strong>
            <span>${htmlEscape(fact.name)}</span>
          </div>`).join("")}</div>`
      : `<p class="missing">该项目暂时没有已核验量化事实。关系信息仍可继续探索。</p>`;

    els.detail.innerHTML = `
      <p class="project-material">${htmlEscape(material.name)} · ${htmlEscape(project.family)}</p>
      <h3 class="project-title" id="detail-title">${htmlEscape(project.name)}</h3>
      <div class="project-meta">
        <span class="meta-chip">${htmlEscape(project.province)}${project.city ? ` · ${htmlEscape(project.city)}` : ""}</span>
        <span class="meta-chip">${htmlEscape(project.originPeriod || "年代待考")}</span>
        <span class="meta-chip">${htmlEscape(project.heritageId || "编号待考")}</span>
      </div>
      <p class="detail-note">${htmlEscape(project.note || `${project.rawMaterial}经过${project.techniques.join("、")}等技法转化为${project.intermediate}。`)}</p>
      <section class="detail-section">
        <p class="section-label"><span>原料到用途</span><span>${project.edgeCount} 条项目关系</span></p>
        <div class="tag-list">
          <span class="tag">${htmlEscape(project.rawMaterial)}</span>
          ${project.techniques.map((name) => `<span class="tag">${htmlEscape(name)}</span>`).join("")}
          ${project.uses.map((name) => `<span class="tag">${htmlEscape(name)}</span>`).join("")}
        </div>
      </section>
      <section class="detail-section">
        <p class="section-label"><span>工序路径</span><span>${project.process.length ? `${project.process.length} 步` : "待补充"}</span></p>
        ${process}
      </section>
      <section class="detail-section">
        <p class="section-label"><span>量化事实</span><span>${project.facts.length ? `${project.facts.length} 条` : "待补充"}</span></p>
        ${facts}
      </section>
      ${project.sourceUrl ? `<a class="source-link" href="${htmlEscape(project.sourceUrl)}" target="_blank" rel="noreferrer">查看 ${htmlEscape(project.sourceName || "项目来源")}</a>` : ""}
    `;

    els.detail.querySelectorAll(".process-step").forEach((button) => {
      button.addEventListener("click", () => {
        els.detail.querySelectorAll(".process-step").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
      });
    });
  }

  function updatePath() {
    const material = currentMaterial();
    const project = projectMap.get(state.projectId);
    els.activePath.textContent = project
      ? `${material.category} / ${material.name} / ${project.name}`
      : `${material.category} / ${material.name}`;
  }

  function updateLegend() {
    const material = currentMaterial();
    if (state.view === "relation") {
      els.legend.innerHTML = `
        <span class="legend-item" style="color:${material.color}"><i class="legend-mark line"></i>材料关联</span>
        <span class="legend-item" style="color:#70b2a8"><i class="legend-mark round"></i>技法</span>
        <span class="legend-item" style="color:#c69a68"><i class="legend-mark"></i>用途</span>`;
      els.title.textContent = "关系探索";
      els.hint.textContent = "点击项目节点查看工序与量化事实；悬停可追踪一条完整路径。";
    } else if (state.view === "timeline") {
      els.legend.innerHTML = `<span class="legend-item" style="color:${material.color}"><i class="legend-mark round"></i>${material.name}相关项目</span>`;
      els.title.textContent = "时间脉络";
      els.hint.textContent = "项目按起源与兴盛时期匹配；点击圆点查看具体项目。";
    } else {
      els.legend.innerHTML = `<span class="legend-item" style="color:${material.color}"><i class="legend-mark round"></i>项目数量</span>`;
      els.title.textContent = "地域分布";
      els.hint.textContent = "圆越大，当前材料在该省级地域中的项目越多。";
    }
  }

  function renderViz() {
    if (state.view === "relation") renderRelation();
    else if (state.view === "timeline") renderTimeline();
    else renderRegion();
    updateLegend();
  }

  function render() {
    renderMaterialRail();
    renderDetail();
    renderViz();
    updatePath();
  }

  document.querySelectorAll(".view-tab").forEach((button) => {
    button.addEventListener("click", () => setView(button.dataset.view));
  });

  els.search.addEventListener("input", () => {
    state.query = els.search.value;
    const matches = currentProjects();
    if (!matches.some((project) => project.id === state.projectId)) state.projectId = matches[0]?.id || null;
    renderDetail();
    renderViz();
    updatePath();
  });

  document.getElementById("reset-view").addEventListener("click", () => {
    state.view = "relation";
    state.query = "";
    els.search.value = "";
    document.querySelectorAll(".view-tab").forEach((item) => {
      const active = item.dataset.view === "relation";
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", active ? "true" : "false");
    });
    setMaterial(data.materials[0].id);
  });

  state.projectId = currentMaterial()?.projectIds[0] || null;
  render();

  function registerWebMcp() {
    const context = document.modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    const register = (tool) => {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(() => {});
      } catch (_) {}
    };
    register({
      name: "select_material",
      title: "选择材料",
      description: "按材料ID或中文名称切换图谱中的当前材料，并更新可视化和项目详情。",
      inputSchema: {
        type: "object",
        properties: {
          material: { type: "string", description: "材料ID（如M01）或材料名称（如蚕丝）" },
        },
        required: ["material"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute(input) {
        const value = String(input?.material || "").trim();
        const material = data.materials.find((item) => item.id === value || item.name === value);
        if (!material) throw new Error("没有找到该材料");
        setMaterial(material.id);
        return { materialId: material.id, materialName: material.name, projectCount: material.projectCount };
      },
    });
    register({
      name: "show_visualization_view",
      title: "切换可视化视图",
      description: "切换到关系、时间或地域视图，并保留当前材料选择。",
      inputSchema: {
        type: "object",
        properties: { view: { type: "string", enum: ["relation", "timeline", "region"] } },
        required: ["view"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute(input) {
        setView(input?.view);
        return { view: state.view, material: currentMaterial()?.name || null };
      },
    });
    register({
      name: "read_current_selection",
      title: "读取当前选择",
      description: "读取图谱当前选中的材料、项目和视图，不改变页面。",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: false },
      execute() {
        return {
          material: currentMaterial()?.name || null,
          project: projectMap.get(state.projectId)?.name || null,
          view: state.view,
        };
      },
    });
  }

  registerWebMcp();
})();
