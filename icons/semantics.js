(() => {
  'use strict';
  const icons=window.CRAFT_ICONS, data=window.MATERIAL_DATA;
  const useEntries={
    '衣被服饰':['包袱','宫廷织物','家居织物','服饰','生活织物','花带','被面','首饰','龙被'],
    '器皿日用':['器皿','日用品','生活器具','生活用具','茶具','茶器','餐具'],
    '书画典籍':['书法','书画复制','书画用纸','书籍','典籍印刷','出版','图像传播','文化载体','漆画','绘画','装裱'],
    '建筑家居':['园林','宗祠','家具','家具装饰','屏风','建筑','建筑装饰','民居','牌坊'],
    '礼仪宗教':['宗教','礼仪','节庆'],
    '陈设赏玩':['人物','印材','印章','宫廷陈设','工艺品','瓷塑','装饰','赏玩','陈设','陈设瓷'],
    '流通与其他':['外销瓷','工艺','贸易品']
  };
  const useMap=new Map(Object.entries(useEntries).flatMap(([group,names])=>names.map(name=>[name,group])));
  const useGroup=name=>useMap.get(name)||'流通与其他';
  const techniqueIcons=new Map(icons.filter(i=>i.group==='technique').map(i=>[i.name,i.id]));
  const useIcons=new Map(icons.filter(i=>i.group==='use').map(i=>[i.name,i.id]));
  window.CraftAtlas={
    useGroups:Object.keys(useEntries),useGroup,
    relationIconId(project,kind,key){return kind==='material'?key:kind==='technique'?techniqueIcons.get(project.techniqueCategory):useIcons.get(useGroup(key));},
    projectsForIcon(icon){return data.projects.filter(p=>icon.group==='material'?p.materials.includes(icon.id):icon.group==='technique'?p.techniqueCategory===icon.name:p.uses.some(name=>useGroup(name)===icon.name));}
  };
})();
