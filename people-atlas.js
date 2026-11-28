(() => {
  'use strict';
  const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const button = (cls, text, action) => { const n = make('button', cls, text); n.type = 'button'; n.addEventListener('click', action); return n; };
  const link = (title, url) => { const n = make('a', '', title + ' ↗'); n.href = url; n.target = '_blank'; n.rel = 'noreferrer'; return n; };
  window.PeopleAtlas = {
    create({ host, detail, filterHost, data, projects, onProject, onSelect, onClear, onFilter, getQuery, getCraft, setCraft }) {
      const projectById = new Map(projects.map(p => [p.id, p])), peopleById = new Map(data.people.map(p => [p.id, p]));
      const f = { initial: '', role: '', batch: '', era: '' };
      let selected = null, visible = [], signature = '';
      const crafts = p => [...new Set(p.projects.map(x => projectById.get(x.id)?.techniqueCategory).filter(Boolean))];
      const roleOrder = ['传承人', '作品作者', '文献作者', '技艺创立者', '技艺改进者'];
      const roleClass = role => ['inheritor', 'maker', 'writer', 'founder'][roleOrder.indexOf(role)] || 'maker';
      const batchYears = { '第一批': 2007, '第二批': 2008, '第三批': 2009, '第四批': 2012, '第五批': 2018, '第六批': 2025 };
      const batchLabel = value => batchYears[value] ? batchYears[value] + '年认定（' + value + '）' : '认定年份未公布';
      const textFor = p => [p.name, p.pinyin, p.initials, p.initial, p.place, p.period, ...p.roles, ...crafts(p), ...p.works.map(w => w.title), ...(p.contributions || []).map(c => c.title), ...p.projects.map(x => projectById.get(x.id)?.name)].join(' ').toLowerCase();

      host.innerHTML = `<header class="people-heading"><div><p>NAMES OF CRAFT</p><h2>百工名谱</h2><span>由人入艺，循线相逢。</span></div><div class="people-count" id="peopleCount" role="status"></div></header><div class="people-toolbar"><p>首字母、材料与身份条件统一收于「筛选」。</p><button type="button" id="peopleScope" aria-expanded="false">收录范围</button><button type="button" id="peopleExport">导出当前人物</button></div><div class="people-workspace"><section id="peopleCoverage" class="people-coverage" hidden></section><div class="people-reading-guide"><p><span>人物圆点：赭色为历史人物，青色为近现代人物。</span></p><div id="peopleRoles" class="people-role-key" aria-label="人物身份图例"></div></div><div class="people-result-heading"><h3>人物 · 关系网络</h3><span id="peopleSelection"></span></div><div id="peopleNames" class="people-network" aria-label="古今人物关系网络"></div><p class="people-reading-key">赭色细线：同工艺关联；青色虚线：有文献依据的师承或合作。共同关联不等于师承。肖像、贡献和出处见人物详情。</p></div>`;
      filterHost.innerHTML = `<div class="filter-title"><span>人</span><b>人物索引</b><button type="button" class="filter-all" id="peopleClear">全选人物</button></div><p class="person-filter-note">与工艺、材料共同筛选；支持中文、拼音或姓名缩写。</p><label class="person-filter-label">姓名首字母</label><div id="personInitialFilters" class="person-initials"></div><label class="person-filter-label" for="peopleRole">身份</label><select id="peopleRole"><option value="">全部身份</option></select><label class="person-filter-label" for="peopleBatch">国家级传承人认定年份</label><select id="peopleBatch"><option value="">全部认定年份</option></select><label class="person-filter-label" for="peopleEra">人物时期</label><select id="peopleEra"><option value="">全部时期</option><option>历史人物</option><option>近现代人物</option></select>`;
      const board = host.querySelector('#peopleNames');
      const drawer=make('section','people-tools-drawer');drawer.id='peopleToolsDrawer';drawer.hidden=true;drawer.setAttribute('aria-label','图例、说明与浏览路径');
      const drawerHeading=make('header','people-tools-heading');drawerHeading.append(make('b','','图例与路径'),button('','收起 ×',()=>toggleTools(false)));drawer.append(drawerHeading);
      const toolsButton=button('people-tools-toggle','图例与路径',()=>toggleTools(drawer.hidden));toolsButton.id='peopleToolsToggle';toolsButton.setAttribute('aria-controls',drawer.id);toolsButton.setAttribute('aria-expanded','false');
      const status=make('div','people-status gallery-status'),actions=make('div','people-status-actions');
      status.append(host.querySelector('#peopleCount'),actions);actions.append(toolsButton);host.querySelector('.people-heading').append(status);
      ['.people-toolbar','.people-reading-guide','.people-result-heading','.people-reading-key','#peopleCoverage'].forEach(selector=>drawer.append(host.querySelector(selector)));
      host.append(drawer);
      function toggleTools(open){drawer.hidden=!open;toolsButton.setAttribute('aria-expanded',String(open));if(open)window.AtlasMotion?.enter(drawer,.28);else toolsButton.focus({preventScroll:true});}
      drawer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();toggleTools(false);}});
      const network = PeopleNetwork({host:board,data,projects,onPerson:selectPerson,onProject,onReset(){clearSelection();detail.hidden=true;delete detail.dataset.person;onSelect(null);}});
      drawer.insertBefore(board.querySelector('.network-navigation'),drawer.querySelector('#peopleCoverage'));
      actions.append(board.querySelector('.network-zoom'));
      const controls = { role: filterHost.querySelector('#peopleRole'), batch: filterHost.querySelector('#peopleBatch'), era: filterHost.querySelector('#peopleEra') };
      [...new Set(data.people.flatMap(p => p.roles))].sort().forEach(v => controls.role.appendChild(make('option', '', v)));
      const batchOrder = ['第一批', '第二批', '第三批', '第四批', '第五批', '第六批', '未公布批次'];
      [...new Set(data.people.filter(p => p.roles.includes('传承人')).map(p => p.facts?.batch || '未公布批次'))].sort((a, b) => batchOrder.indexOf(a) - batchOrder.indexOf(b)).forEach(v => { const option = make('option', '', batchLabel(v)); option.value = v; controls.batch.appendChild(option); });
      Object.entries(controls).forEach(([key, n]) => n.addEventListener('change', () => { f[key] = n.value; onFilter(); }));
      const initialCounts = new Map();
      data.people.forEach(p => initialCounts.set(p.initial, (initialCounts.get(p.initial) || 0) + 1));
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(v => {
        const n = button('', v, () => { f.initial = f.initial === v ? '' : v; onFilter(); }); n.dataset.initial = v; n.disabled = !initialCounts.has(v); n.title = `${v} · ${initialCounts.get(v) || 0} 人`; filterHost.querySelector('#personInitialFilters').appendChild(n);
      });
      filterHost.querySelector('#peopleClear').addEventListener('click', onClear);
      function clearSelection() { selected = null; board.querySelectorAll('[data-person]').forEach(n => n.setAttribute('aria-pressed', 'false')); }
      function selectPerson(id) {
        const p = peopleById.get(id); if (!p) return;
        network.focusPerson(id);
        selected = id; board.querySelectorAll('[data-person]').forEach(n => n.setAttribute('aria-pressed', String(n.dataset.person === id)));
        detail.replaceChildren(); detail.dataset.person = id;
        const tags = make('div', 'person-tags'); p.roles.forEach(v => tags.appendChild(make('span', '', v)));
        detail.append(make('p', 'person-kicker', `${p.group} / ${p.period}`), make('h2', '', p.name), make('p', 'person-pinyin', `${p.pinyin} · ${p.initials}`), tags, make('p', 'person-place', p.place), make('p', 'person-bio', p.bio));
        if (p.portrait) {
          const figure = make('figure', 'person-portrait'), img = make('img'); img.src = p.portrait.file; img.alt = p.name + '的人物照片'; img.loading = 'lazy'; img.addEventListener('error', () => { figure.hidden = true; });
          const caption = make('figcaption'); caption.appendChild(link(p.portrait.credit, p.portrait.sourceUrl)); figure.append(img, caption); detail.insertBefore(figure, detail.querySelector('.person-bio'));
        }
        if (p.facts) {
          const facts = make('dl', 'person-facts');
          [['项目名称', 'officialProject'], ['项目编号', 'projectCode'], ['申报地区／单位', 'declaredUnit'], ['认定批次', 'batch'], ['名录编号', 'rosterNumber'], ['出生年月', 'birthDate'], ['性别', 'gender'], ['民族', 'ethnicity'], ['门类', 'category'], ['认定级别', 'level']].forEach(([label, key]) => facts.append(make('dt', '', label), make('dd', '', key === 'batch' && p.facts[key] ? batchLabel(p.facts[key]) : p.facts[key] || '官方档案未公布')));
          detail.appendChild(facts);
        }
        if (p.contributions?.length) { const section=make('section','person-contributions'); section.appendChild(make('h3','','技艺贡献')); p.contributions.forEach(c=>{const row=make('article'); row.append(make('b','',c.title),make('p','person-bio',c.description),link('贡献出处',c.url));section.append(row);});detail.append(section); }
        const connections = make('section', 'person-connections'); connections.appendChild(make('h3', '', '由人入艺'));
        p.projects.forEach(x => { const project = projectById.get(x.id); if (!project) return; const n = button('person-project', undefined, () => onProject(x.id)); n.dataset.personProject = x.id; n.append(make('b', '', project.name + ' ↗'), make('small', '', x.relation)); connections.appendChild(n); }); detail.appendChild(connections);
        const works = make('section', 'person-works'); works.appendChild(make('h3', '', `作品与著述 · ${p.works.length} 条已收录`));
        if (!p.works.length) works.appendChild(make('p', 'person-empty', '本次未收录可核实的署名作品条目，可从资料出处继续查阅。'));
        p.works.forEach(w => { const card = make('article', 'person-work'); if (w.image) { const img = make('img'); img.src = w.image; img.alt = w.title; img.loading = 'lazy'; card.appendChild(img); } card.append(link(w.title, w.url), make('small', '', w.note)); works.appendChild(card); }); detail.appendChild(works);
        const edges = data.relations.filter(e => e.from === id || e.to === id);
        if (edges.length) { const section = make('section', 'person-relations'); section.appendChild(make('h3', '', '有据可查的关系')); edges.forEach(e => { const other = peopleById.get(e.from === id ? e.to : e.from), row = make('article'); const n = button('', `${peopleById.get(e.from).name} → ${peopleById.get(e.to).name}`, () => selectPerson(other.id)); n.dataset.relatedPerson = other.id; row.append(make('small', '', e.label), n, make('p', '', e.description), link('关系出处', e.url)); section.appendChild(row); }); detail.appendChild(section); }
        const peers = data.people.filter(other => other.id !== id && other.projects.some(x => p.projects.some(y => x.id === y.id)));
        if (peers.length) { const section = make('section', 'person-peers'); section.append(make('h3', '', '同技艺对读'), make('p', '', '以下为共同关联技艺，不表示师承关系。')); peers.forEach(other => section.appendChild(button('', other.name, () => selectPerson(other.id)))); detail.appendChild(section); }
        const sources = make('section', 'person-sources'); sources.appendChild(make('h3', '', '资料出处')); p.sources.forEach(s => sources.appendChild(link(s.title, s.url))); sources.appendChild(make('small', '', `资料核对：${data.checked} · 围绕现有41项技艺收录，非全国人物完整名录。`)); detail.appendChild(sources);
        detail.hidden=false;onSelect(p);window.AtlasMotion?.enter(detail,.32);
      }
      function render() {
        const projectCount = new Set(visible.flatMap(p => p.projects.map(x => x.id))).size;
        host.querySelector('#peopleCount').textContent = visible.length === data.people.length ? '已收录 ' + data.people.length + ' 位人物 · ' + projectCount + ' 项技艺' : '找到 ' + visible.length + ' 位人物 · 本库共 ' + data.people.length + ' 位';
        host.querySelector('#peopleSelection').textContent = [f.initial && '首字母 ' + f.initial, getCraft(), f.role, f.batch && batchLabel(f.batch), f.era, getQuery() && '检索 ' + getQuery()].filter(Boolean).join(' · ') || '点人物、技艺或作品，继续探索';
        const key = host.querySelector('#peopleRoles'); key.replaceChildren();
        roleOrder.forEach(role => { const total = visible.filter(p => p.roles.includes(role)).length; const item = make('span', 'people-role-mark ' + roleClass(role)); item.append(make('i'), make('span', '', role), make('b', '', total + '位')); key.appendChild(item); });
        filterHost.querySelectorAll('[data-initial]').forEach(n => n.setAttribute('aria-pressed', String(f.initial === n.dataset.initial)));
        filterHost.querySelector('#peopleClear').setAttribute('aria-pressed', String(!Object.values(f).some(Boolean) && !getQuery() && !getCraft()));
        network.update(visible);
      }
      const coverage = host.querySelector('#peopleCoverage');
      coverage.append(make('h3', '', '本次收录范围'), make('p', '', data.scope), make('p', '', `${data.people.length} 位人物，含 ${data.people.filter(p => p.facts?.level === '国家级').length} 位国家级代表性传承人；${data.people.reduce((n, p) => n + p.works.length, 0)} 条已核实署名作品与著述。作品条目以可核实资料为限，不等同于作品全集。`));
      coverage.appendChild(make('p', '', `已核对并收录 ${data.people.filter(p => p.portrait).length} 位人物照片；照片出处见每位人物详情。其余人物以姓氏字卡呈现。`));
      const table = make('table'); const head = make('tr'); ['技艺', '收录人数', '核对范围／来源'].forEach(t => head.appendChild(make('th', '', t))); table.appendChild(head);
      data.coverage.forEach(x => { const row = make('tr'); row.append(make('td', '', x.name), make('td', '', `${x.people} 人`)); const source = make('td'); source.appendChild(link(x.scope || '项目官方名录', x.source)); row.appendChild(source); table.appendChild(row); }); coverage.appendChild(table);
      host.querySelector('#peopleScope').addEventListener('click', event => { coverage.hidden = !coverage.hidden; event.currentTarget.setAttribute('aria-expanded', String(!coverage.hidden)); });
      host.querySelector('#peopleExport').addEventListener('click', () => {
        const rows = [['姓名', '拼音', '姓名缩写', '首字母', '工艺大类', '身份', '认定批次', '出生年月', '申报地区／单位', '项目编号', '已收录作品', '资料来源'], ...visible.map(p => [p.name, p.pinyin, p.initials, p.initial, crafts(p).join('；'), p.roles.join('；'), p.facts?.batch, p.facts?.birthDate, p.facts?.declaredUnit, p.facts?.projectCode, p.works.map(w => w.title).join('；'), p.sources.map(s => s.url).join('；')])];
        const csv = '\uFEFF' + rows.map(row => row.map(v => '"' + String(v || '').replaceAll('"', '""') + '"').join(',')).join('\r\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const a = make('a'); a.href = url; a.download = `山河百工图-人物-${visible.length}人.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      return {
        update(matches) {
          const query = getQuery().trim().toLowerCase();
          visible = data.people.filter(p => p.projects.some(x => projectById.has(x.id) && matches(projectById.get(x.id))) && (!f.initial || p.initial === f.initial) && (!f.role || p.roles.includes(f.role)) && (!f.batch || (p.roles.includes('传承人') && (p.facts?.batch || '未公布批次') === f.batch)) && (!f.era || p.era === f.era) && (!query || query.split(/\s+/).every(v => textFor(p).includes(v))));
          const key = JSON.stringify([visible.map(p => p.id), f, getCraft(), query]);
          if (key !== signature) { signature = key; if (selected && !visible.some(p => p.id === selected)) { clearSelection(); onSelect(null); } render(); }
          return new Set(visible.flatMap(p => p.projects.map(x => x.id)));
        },
        clearSelection,
        resetFilters() { Object.keys(f).forEach(key => { f[key] = ''; }); Object.values(controls).forEach(n => { n.value = ''; }); signature = ''; },
        selectFirst() { if (visible[0]) selectPerson(visible[0].id); },
        renderSearchResults(target) { if (!visible.length) target.appendChild(make('p', '', '未找到对应人物，可调整姓名或筛选条件。')); visible.slice(0, 12).forEach(p => { const n = button('', undefined, () => selectPerson(p.id)); n.append(make('b', '', p.name), make('small', '', `${p.initials} · ${crafts(p).join(' / ')}`)); target.appendChild(n); }); },
        visiblePeople: () => visible.slice()
      };
    }
  };
})();
