(function () {
  const data = window.MATERIAL_DATA;
  const svg = document.getElementById("atlas");
  const NS = "http://www.w3.org/2000/svg";
  const W = 1600;
  const plotLeft = 165;
  const plotRight = 1540;
  const plotWidth = plotRight - plotLeft;
  const periods = data.periods;
  const materials = data.materials;
  const projects = data.projects;
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const materialMap = new Map(materials.map((m) => [m.id, m]));

  const mineralColors = [
    "#b7883e", "#a65b43", "#9b8d51", "#5f8070",
    "#42675d", "#b1a47f", "#866846", "#68818d",
    "#727c86", "#963f34", "#3f7480", "#765064",
  ];

  function make(tag, attrs = {}, text = "") {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  }

  function add(node) { svg.appendChild(node); return node; }
  function text(x, y, value, className, anchor = "start") {
    return add(make("text", { x, y, class: className, "text-anchor": anchor }, value));
  }
  function curve(x1, y1, x2, y2) {
    const mid = (y1 + y2) / 2;
    return `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`;
  }

  function periodIndex(value) {
    const label = String(value || "");
    const aliases = [
      ["先秦", "新石器", "夏", "商", "周", "春秋", "战国"],
      ["秦汉", "秦", "汉"],
      ["魏晋南北朝", "魏晋", "南北朝", "东晋"],
      ["隋唐", "隋", "唐"],
      ["五代宋元", "五代", "宋"],
      ["元"], ["明"], ["清", "近代", "民国"], ["现代", "当代", "新中国"],
    ];
    for (let i = 0; i < aliases.length; i += 1) {
      if (aliases[i].some((item) => label.includes(item))) return Math.min(i, periods.length - 1);
    }
    return periods.length - 1;
  }

  const bandWidth = plotWidth / periods.length;
  const periodX = (index) => plotLeft + index * bandWidth + bandWidth / 2;
  const projectPeriod = new Map();
  projects.forEach((project) => projectPeriod.set(project.id, periodIndex(`${project.originPeriod} ${project.flourishPeriod}`)));

  // Base silk field and period structure
  add(make("rect", { x: 0, y: 0, width: W, height: 920, fill: "rgba(255,255,255,.03)" }));
  periods.forEach((period, index) => {
    add(make("rect", { x: plotLeft + index * bandWidth, y: 34, width: bandWidth, height: 838, class: `period-band${index % 2 ? " alt" : ""}` }));
    add(make("line", { x1: plotLeft + index * bandWidth, y1: 34, x2: plotLeft + index * bandWidth, y2: 872, class: "grid-line" }));
    text(periodX(index), 55, period.name, "period-label", "middle");
    text(periodX(index), 71, period.range.replace("约公元", "").slice(0, 16), "period-range", "middle");
  });
  add(make("line", { x1: plotRight, y1: 34, x2: plotRight, y2: 872, class: "grid-line" }));

  // Section labels
  [
    ["天", "时代项目密度", 118],
    ["地", "地域分布", 221],
    ["材", "材料与项目", 374],
    ["工", "技法谱系", 695],
    ["器", "主要用途", 822],
  ].forEach(([name, sub, y]) => {
    text(48, y, name, "section-name");
    text(84, y - 2, sub, "section-sub");
  });

  // 天 · time density ridge
  const periodCounts = periods.map((_, index) => projects.filter((project) => projectPeriod.get(project.id) === index).length);
  const maxPeriodCount = Math.max(...periodCounts, 1);
  const ridgeBase = 175;
  const points = periodCounts.map((count, index) => [periodX(index), ridgeBase - (count / maxPeriodCount) * 64]);
  const ridgePath = [
    `M ${points[0][0]} ${ridgeBase}`,
    ...points.map(([x, y], index) => `${index ? "L" : "L"} ${x} ${y}`),
    `L ${points.at(-1)[0]} ${ridgeBase} Z`,
  ].join(" ");
  add(make("path", { d: ridgePath, class: "ridge-fill" }));
  add(make("path", { d: `M ${points.map(([x, y]) => `${x} ${y}`).join(" L ")}`, class: "ridge-line" }));
  periodCounts.forEach((count, index) => {
    text(periodX(index), points[index][1] - 9, String(count), "axis-note", "middle");
  });
  text(plotRight, 171, "项目数量", "axis-note", "end");
  add(make("line", { x1: 32, y1: 190, x2: 1568, y2: 190, class: "layer-rule" }));

  // 地 · provinces located by the mean time position of their projects
  const regionGroups = new Map();
  projects.forEach((project) => {
    const name = project.province || "地域待考";
    if (!regionGroups.has(name)) regionGroups.set(name, []);
    regionGroups.get(name).push(project);
  });
  const regions = [...regionGroups.entries()].sort((a, b) => {
    const ai = a[1].reduce((sum, p) => sum + projectPeriod.get(p.id), 0) / a[1].length;
    const bi = b[1].reduce((sum, p) => sum + projectPeriod.get(p.id), 0) / b[1].length;
    return ai - bi;
  });
  const regionSlots = new Map();
  regions.forEach(([region, items], index) => {
    const avg = items.reduce((sum, project) => sum + projectPeriod.get(project.id), 0) / items.length;
    const baseX = plotLeft + avg * bandWidth + bandWidth / 2;
    const slotKey = Math.round(avg);
    const slot = regionSlots.get(slotKey) || 0;
    regionSlots.set(slotKey, slot + 1);
    const x = Math.max(plotLeft + 34, Math.min(plotRight - 34, baseX + (slot - 1) * 38));
    const y = 220 + (index % 2) * 28;
    add(make("line", { x1: x, y1: 191, x2: x, y2: y - 10, class: "region-stem" }));
    add(make("circle", { cx: x, cy: y, r: 6 + Math.min(items.length, 5) * 1.2, fill: "rgba(96,121,110,.55)", stroke: "#526b61", "stroke-width": 1 }));
    text(x, y + 22, region.replace("省", "").replace("自治区", ""), "axis-note", "middle");
    text(x, y + 33, `${items.length}项`, "period-range", "middle");
  });
  add(make("line", { x1: 32, y1: 277, x2: 1568, y2: 277, class: "layer-rule" }));

  // 材 · material rivers and all project nodes
  const materialTop = 307;
  const materialGap = 27;
  const materialY = new Map();
  const projectPos = new Map();
  const occupied = new Map();

  materials.forEach((material, materialIndex) => {
    const y = materialTop + materialIndex * materialGap;
    materialY.set(material.id, y);
    const color = mineralColors[materialIndex % mineralColors.length];
    const riverWidth = 1.5 + material.projectCount * 0.56;
    add(make("path", { d: `M ${plotLeft} ${y} C ${plotLeft + 380} ${y - 5}, ${plotRight - 380} ${y + 5}, ${plotRight} ${y}`, class: "material-river", stroke: color, "stroke-width": riverWidth }));
    add(make("circle", { cx: 144, cy: y, r: 5, fill: color }));
    text(132, y + 4, material.name, "material-label", "end");
    text(plotRight + 11, y + 3, `${material.projectCount}`, "material-meta");

    const linked = material.projectIds.map((id) => projectMap.get(id)).filter(Boolean);
    linked.forEach((project) => {
      const period = projectPeriod.get(project.id);
      const key = `${material.id}-${period}`;
      const slot = occupied.get(key) || 0;
      occupied.set(key, slot + 1);
      const x = periodX(period) + (slot - (linked.filter((p) => projectPeriod.get(p.id) === period).length - 1) / 2) * 18;
      if (!projectPos.has(project.id)) projectPos.set(project.id, { x, y, materialId: material.id });
      else {
        const primary = projectPos.get(project.id);
        add(make("path", { d: `M ${primary.x} ${primary.y} Q ${(primary.x + x) / 2 + 18} ${(primary.y + y) / 2} ${x} ${y}`, class: "secondary-link" }));
      }
    });
  });

  const keyProjects = [...projects]
    .sort((a, b) => (b.facts.length * 3 + b.process.length + b.edgeCount) - (a.facts.length * 3 + a.process.length + a.edgeCount))
    .slice(0, 12);
  const keyIds = new Set(keyProjects.map((p) => p.id));

  projects.forEach((project) => {
    const pos = projectPos.get(project.id);
    if (!pos) return;
    const materialIndex = materials.findIndex((m) => m.id === pos.materialId);
    const color = mineralColors[Math.max(0, materialIndex) % mineralColors.length];
    const radius = 3.8 + Math.min(project.edgeCount, 15) * 0.27;
    add(make("circle", {
      cx: pos.x, cy: pos.y, r: radius,
      fill: color,
      class: `project-node${keyIds.has(project.id) ? " key-node" : ""}`,
    }));
  });

  const labelRows = [292, 625, 646];
  keyProjects.forEach((project, index) => {
    const pos = projectPos.get(project.id);
    if (!pos) return;
    const above = index < 4;
    const labelY = above ? labelRows[0] : labelRows[1 + (index % 2)];
    const labelX = above
      ? plotLeft + (index + 1) * (plotWidth / 5)
      : plotLeft + (index - 4 + 0.5) * (plotWidth / 8);
    add(make("line", { x1: pos.x, y1: pos.y + (above ? -8 : 8), x2: labelX, y2: labelY + (above ? 5 : -8), class: "leader" }));
    text(labelX, labelY, project.name.length > 14 ? `${project.name.slice(0, 14)}…` : project.name, "node-label", "middle");
  });
  add(make("line", { x1: 32, y1: 664, x2: 1568, y2: 664, class: "layer-rule" }));

  // 工 · technique category nodes connected from all projects
  const techniqueGroups = new Map();
  projects.forEach((project) => {
    const name = project.techniqueCategory || "其他技艺";
    if (!techniqueGroups.has(name)) techniqueGroups.set(name, []);
    techniqueGroups.get(name).push(project);
  });
  const techniqueEntries = [...techniqueGroups.entries()].sort((a, b) => b[1].length - a[1].length);
  const techniqueY = 725;
  const techniquePos = new Map();
  techniqueEntries.forEach(([name, items], index) => {
    const x = plotLeft + (index + 0.5) * (plotWidth / techniqueEntries.length);
    techniquePos.set(name, { x, y: techniqueY });
    items.forEach((project) => {
      const pos = projectPos.get(project.id);
      if (!pos) return;
      add(make("path", { d: curve(pos.x, pos.y + 7, x, techniqueY - 14), class: "craft-link" }));
    });
    add(make("circle", { cx: x, cy: techniqueY, r: 11 + Math.min(items.length, 9) * 1.2, fill: "rgba(51,77,89,.15)", stroke: "#48606a", "stroke-width": 1.2 }));
    text(x, techniqueY + 4, name, "band-label", "middle");
    text(x, techniqueY + 31, `${items.length}项`, "band-count", "middle");
  });
  add(make("line", { x1: 32, y1: 775, x2: 1568, y2: 775, class: "layer-rule" }));

  // 器 · most common uses, with aggregated technique-to-use flows
  const useCounts = new Map();
  const useTechnique = new Map();
  projects.forEach((project) => {
    project.uses.forEach((use) => {
      useCounts.set(use, (useCounts.get(use) || 0) + 1);
      const key = `${project.techniqueCategory || "其他技艺"}|||${use}`;
      useTechnique.set(key, (useTechnique.get(key) || 0) + 1);
    });
  });
  const topUses = [...useCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 9);
  const useY = 844;
  const usePos = new Map();
  topUses.forEach(([name, count], index) => {
    const x = plotLeft + (index + 0.5) * (plotWidth / topUses.length);
    usePos.set(name, { x, y: useY });
    add(make("rect", { x: x - 38, y: useY - 15, width: 76, height: 30, fill: "rgba(163,72,53,.08)", stroke: "rgba(163,72,53,.42)", "stroke-width": 1 }));
    text(x, useY + 4, name.length > 6 ? `${name.slice(0, 6)}…` : name, "band-label", "middle");
    text(x, useY + 28, `${count}次`, "band-count", "middle");
  });
  useTechnique.forEach((count, key) => {
    const [technique, use] = key.split("|||");
    const from = techniquePos.get(technique);
    const to = usePos.get(use);
    if (!from || !to) return;
    add(make("path", { d: `M ${from.x} ${from.y + 16} C ${from.x} 790, ${to.x} 806, ${to.x} ${to.y - 16}`, class: "use-link", "stroke-width": Math.min(5, 0.6 + count * 0.65) }));
  });

  // Reading note and compact legend marks
  text(48, 902, "全貌中保留全部项目节点；仅标注数据较完整或关系较丰富的代表项目。", "axis-note");
  add(make("circle", { cx: 1320, cy: 897, r: 5, fill: mineralColors[0], class: "project-node" }));
  text(1333, 901, "项目", "axis-note");
  add(make("line", { x1: 1382, y1: 897, x2: 1411, y2: 897, stroke: "#334d59", "stroke-width": 2 }));
  text(1420, 901, "技法关联", "axis-note");
  add(make("line", { x1: 1490, y1: 897, x2: 1519, y2: 897, stroke: "#a34835", "stroke-width": 2 }));
  text(1528, 901, "器用流向", "axis-note");
})();
