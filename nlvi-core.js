/* Shared, deterministic query engine. No generated code is ever executed. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtlasQuery = api;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  'use strict';
  const views = ['map', 'grid', 'spectrum', 'people', 'history', 'compare'];
  const defaults = () => ({ materials: [], technique: null, use: null, province: null, period: null,
    periodFrom: null, periodMode: 'cumulative', query: '', metric: 'projectCount', sort: 'desc', topK: null,
    analysisView: null, highlight: null });
  const originIndex = p => {
    const rules = [/新石器|史前|先秦|商|周|春秋|战国|秦汉以前|距今[四五六七八九]千/, /秦|汉|两汉/,
      /魏晋|南北朝|东晋|六朝|西晋|约1500年/, /隋|唐/, /宋/, /元/, /明/, /清/, /近代|近现代|民国/, /当代|现代|20世纪|二十世纪/];
    const i = rules.findIndex(r => r.test(p.originPeriod || ''));
    return i < 0 ? null : i;
  };
  const useEntries = {
    '衣被服饰': ['包袱','宫廷织物','家居织物','服饰','生活织物','花带','被面','首饰','龙被'],
    '器皿日用': ['器皿','日用品','生活器具','生活用具','茶具','茶器','餐具'],
    '书画典籍': ['书法','书画复制','书画用纸','书籍','典籍印刷','出版','图像传播','文化载体','漆画','绘画','装裱'],
    '建筑家居': ['园林','宗祠','家具','家具装饰','屏风','建筑','建筑装饰','民居','牌坊'],
    '礼仪宗教': ['宗教','礼仪','节庆'], '陈设赏玩': ['人物','印材','印章','宫廷陈设','工艺品','瓷塑','装饰','赏玩','陈设','陈设瓷']
  };
  const useGroup = name => Object.keys(useEntries).find(k => useEntries[k].includes(name)) || '流通与其他';
  const searchText = (p, data) => [p.name,p.province,p.city,p.family,p.rawMaterial,p.intermediate,p.techniqueCategory,
    p.originPeriod,p.flourishPeriod,p.searchExtras,...p.materials.map(id => data.materials.find(m => m.id === id)?.name),...p.techniques,...p.uses].filter(Boolean).join(' ').toLocaleLowerCase();
  function attachSearch(data, people, enrichment) {
    data.projects.forEach(p => {
      p.searchExtras = [
        ...(people?.people || []).filter(person => person.projects.some(x => x.id === p.id)).flatMap(person => [person.name,person.pinyin,person.initials,person.initial,...person.roles,...person.works.map(w => w.title),...(person.contributions || []).map(c => c.title)]),
        ...(enrichment.materialColors || []).filter(c => p.materials.includes(c.materialId)).flatMap(c => [c.name,c.hex]),
        ...(enrichment.projectColors || []).filter(c => c.projectId === p.id).flatMap(c => [c.name,c.hex])
      ].filter(Boolean).join(' ');
    });
  }
  function periodMatch(p, state, data) {
    if (!state.period) return true;
    const i = originIndex(p), end = data.periods.findIndex(d => d.name === state.period);
    if (i === null) return false;
    return state.periodMode === 'exact' ? i === end : state.periodMode === 'range'
      ? i >= data.periods.findIndex(d => d.name === state.periodFrom) && i <= end : i <= end;
  }
  function matches(p, s, data, text = searchText(p, data)) {
    const ids = s.material ? [s.material] : s.materials || [];
    return (!ids.length || p.materials.some(id => ids.includes(id))) && (!s.technique || p.techniqueCategory === s.technique)
      && (!s.use || p.uses.some(u => useGroup(u) === s.use)) && (!s.province || p.province === s.province)
      && periodMatch(p, s, data) && (!s.query || s.query.toLocaleLowerCase().split(/\s+/).every(q => text.includes(q)));
  }
  const nullable = list => ({ type: ['string','null'], ...(list ? { enum: [...list, null] } : {}) });
  function schema(data) {
    const properties = {
      operation: { type: 'string', enum: ['explore','compare','describe','highlight','clarify','unsupported','reset'] },
      materials: { type:'array', items:{ type:'string', enum:data.materials.map(m => m.id) } },
      technique: nullable([...new Set(data.projects.map(p => p.techniqueCategory))]),
      use: nullable([...Object.keys(useEntries), '流通与其他']), province: nullable([...new Set(data.projects.map(p => p.province))]),
      period: nullable(data.periods.map(p => p.name)), periodFrom: nullable(data.periods.map(p => p.name)),
      periodMode: { type:'string', enum:['cumulative','exact','range'] }, query:{ type:'string' },
      metric:{ type:'string', description:'projectCount, originCount, firstPeriod, traits; otherwise the original requested metric, which will be rejected.' },
      sort:{ type:'string', enum:['asc','desc'] }, topK:{ type:['integer','null'] }, view:{ type:'string', enum:views },
      targetMaterial: nullable(data.materials.map(m => m.id)), targetPeriod: nullable(data.periods.map(p => p.name)),
      targetProject: nullable(data.projects.map(p => p.id)), peak:{ type:'boolean' },
      question:{ type:'string', description:'Only a clarification question or missing-data notice. No factual answer or invented values.' }
    };
    return { type:'object', properties, required:Object.keys(properties), additionalProperties:false };
  }
  function validate(value, spec, path = 'intent') {
    const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value === 'number' && Number.isInteger(value) ? 'integer' : typeof value;
    if (!(Array.isArray(spec.type) ? spec.type : [spec.type]).includes(type)) throw new Error(`${path} 类型不合法`);
    if (spec.enum && !spec.enum.includes(value)) throw new Error(`${path} 不在白名单`);
    if (type === 'object') {
      if (Object.keys(value).some(k => !Object.hasOwn(spec.properties,k)) || spec.required.some(k => !Object.hasOwn(value,k))) throw new Error(`${path} 字段不合法`);
      for (const k of spec.required) validate(value[k],spec.properties[k],`${path}.${k}`);
    }
    if (type === 'array') { if (value.length > 12) throw new Error('对象数量过多'); value.forEach(v => validate(v,spec.items,path)); }
    if (type === 'string' && value.length > 1000) throw new Error(`${path} 过长`);
    return value;
  }
  function rows(data, state) {
    const projects = data.projects.filter(p => matches(p,state,data));
    const ids = state.materials?.length ? state.materials : data.materials.map(m => m.id);
    let result = ids.map(id => {
      const material = data.materials.find(m => m.id === id), ps = projects.filter(p => p.materials.includes(id));
      const counts = data.periods.map((_,i) => ps.filter(p => originIndex(p) === i).length);
      const earliest = counts.findIndex(n => n > 0);
      return { id, name:material.name, color:material.color, property:material.property, count:ps.length, counts,
        earliest:earliest < 0 ? null : earliest, unknown:ps.filter(p => originIndex(p) === null).length,
        projects:ps.map(p => ({ id:p.id, name:p.name, originPeriod:p.originPeriod, sourceName:p.sourceName, sourceUrl:p.sourceUrl })) };
    });
    if (!state.materials?.length) result = result.filter(r => r.count);
    result.sort((a,b) => {
      const aa = state.metric === 'firstPeriod' ? a.earliest : a.count, bb = state.metric === 'firstPeriod' ? b.earliest : b.count;
      if (aa === null) return 1; if (bb === null) return -1;
      return (aa-bb)*(state.sort === 'asc' ? 1 : -1) || a.id.localeCompare(b.id);
    });
    return state.topK ? result.slice(0,state.topK) : result;
  }
  function execute(intent, data) {
    validate(intent,schema(data));
    if (intent.topK !== null && (intent.topK < 1 || intent.topK > 12)) throw new Error('排名数量应为 1—12');
    if (!['projectCount','originCount','firstPeriod','traits'].includes(intent.metric)) return { applied:false, message:`现有数据库没有“${intent.metric}”的统一可比数据。可比较收录技艺数、技艺起源时代分布、最早起源线索或定性特性；不能据此推断碳排放、性能或真实使用历史长短。` };
    if (['clarify','unsupported'].includes(intent.operation)) return { applied:false, message:intent.question || '请明确材料、评价指标或指向的图表对象。' };
    if (intent.operation === 'reset') return { applied:true, reset:true, state:defaults(), message:'已清除筛选与对话引用，恢复初始地图。' };
    if (intent.periodMode === 'range' && (!intent.period || !intent.periodFrom || data.periods.findIndex(p => p.name === intent.periodFrom) > data.periods.findIndex(p => p.name === intent.period))) throw new Error('时代范围无效');
    if (intent.periodMode === 'exact' && !intent.period) throw new Error('请选择起源时代');
    if (intent.operation === 'compare' && intent.materials.length < 2) return { applied:false, message:'需要明确至少两种材料。请点选材料，或直接输入材料名称。' };
    const state = { ...defaults(), ...Object.fromEntries(Object.keys(defaults()).filter(k => Object.hasOwn(intent,k)).map(k => [k,intent[k]])),
      materials:[...new Set(intent.materials)], analysisView:['history','compare'].includes(intent.view) ? intent.view : null };
    let result = rows(data,state);
    if (state.topK) { state.materials = result.map(r => r.id); result = rows(data,state); }
    if (intent.peak) {
      if (!['history','compare'].includes(intent.view) || !['originCount','projectCount'].includes(intent.metric)) return { applied:false, message:'请先展示材料历史分布，再指定曲线求最高点。当前图式没有可求峰值的数值曲线。' };
      const candidates = result.filter(r => !intent.targetMaterial || r.id === intent.targetMaterial);
      if (candidates.length !== 1) return { applied:false, message:'请明确要查看哪种材料曲线的最高点。' };
      const r = candidates[0], max = Math.max(...r.counts);
      if (!max) return { applied:false, message:'当前筛选下没有可标记的起源数据点。' };
      state.highlight = { material:r.id, periods:data.periods.filter((_,i) => r.counts[i] === max).map(p => p.name) };
    } else if (intent.targetPeriod || intent.targetMaterial) state.highlight = { material:intent.targetMaterial, periods:intent.targetPeriod ? [intent.targetPeriod] : [] };
    const projects = data.projects.filter(p => matches(p,state,data));
    const selected = intent.targetProject ? projects.find(p => p.id === intent.targetProject) : null;
    if (intent.targetProject && !selected) return { applied:false, message:'指向的技艺不在当前筛选结果中，请先清除冲突条件。' };
    const parts = [`已联动展示 ${projects.length} 项收录技艺。`];
    if (!projects.length) parts.push('这些条件没有交集；可以清除某个筛选后重试。');
    if (intent.operation === 'describe') {
      if (selected) parts.push(`${selected.name}：原料为${selected.rawMaterial}；起源线索为“${selected.originPeriod}”；技法包括${selected.techniques.join('、')}。`);
      else result.filter(r => state.materials.includes(r.id)).forEach(r => parts.push(`${r.name}：${r.property}。`));
    }
    if (state.analysisView) parts.push(...result.map(r => `${r.name}：${r.count} 项；最早收录技艺线索为${r.earliest === null ? '未明确' : data.periods[r.earliest].name}。`));
    if (state.highlight?.periods.length) parts.push(`已标记${state.highlight.periods.join('、')}。${intent.peak ? '并列最高点全部保留。' : ''}`);
    if (intent.targetPeriod) {
      const idx = data.periods.findIndex(p => p.name === intent.targetPeriod);
      parts.push(`该时期记录 ${projects.filter(p => originIndex(p) === idx).length} 项技艺起源线索；记录数量变化不能解释为真实产量增长，现有数据不足以判断变化原因。`);
    }
    parts.push('统计单位为本数据库收录技艺项；时代由原始起源文本粗分，非材料首次使用年代，也非产量或性能。多材料技艺可重复计入各材料。');
    return { applied:true, state, view:intent.view, selectedProject:selected?.id || null, rows:result, projectIds:projects.map(p => p.id),
      message:parts.join('\n'), sources:projects.map(p => ({ id:p.id, name:p.name, url:p.sourceUrl })).filter(p => /^https?:\/\//.test(p.url || '')) };
  }
  return { defaults, originIndex, useGroup, periodMatch, matches, searchText, attachSearch, schema, validate, rows, execute };
});
