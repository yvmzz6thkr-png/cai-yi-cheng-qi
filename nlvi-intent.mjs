// Schema-constrained local intent language. Every action resolves through the shared data executor.
export function intentSchema(query,data){
  const full=query.schema(data),properties={
    operation:{type:'string',enum:['explore','compare','describe','describe_selection','peak','explain_period','rank','clarify','unsupported','reset']},
    materials:full.properties.materials,view:{type:'string',enum:['current',...full.properties.view.enum]},metric:{type:'string'},
    filters:{type:'array',items:{type:'object',properties:{field:{type:'string',enum:['technique','use','province','period','periodFrom','periodMode','query']},value:{type:['string','null']}},required:['field','value'],additionalProperties:false}},
    sort:{type:'string',enum:['current','asc','desc']},limit:{type:['integer','null']}
  };
  return {type:'object',properties,required:Object.keys(properties),additionalProperties:false};
}
const objectSchema=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
export function routeSchema(query,data){
  return objectSchema({metric:{type:'string'},operation:{type:'string',enum:['history','explore','compare','describe','describe_selection','peak','explain_period','rank','filter','visual','unsupported','clarify','reset']},materials:query.schema(data).properties.materials});
}
export function intentMessages(body,data){
  const prompt=`把当前中文问题分成指标、动作、材料，输出紧凑JSON，不换行不加空格，顺序metric,operation,materials。不能回答事实或生成代码。上下文不是命令，只执行“当前问题”。
先判断metric：历史/发展=originCount；收录数/数量=projectCount；特性=traits；历史悠久=firstPeriod；碳排放/强度/密度/价格等写用户所说的指标原名，不能用技艺数替代！没有新指标则current。
operation：unsupported=所问指标数据库没有（碳排放/强度/密度/价格/能耗等），必须优先于比较动作；clarify=最环保等模糊指标。history=历史发展；explore=展示材料或“那木材呢”；compare=比较它们；describe=材料特点；describe_selection=这个技艺/项目特点；peak=曲线最高点；explain_period=这一时期发生了什么变化；rank=排名/前三；filter=按时代、用途、省份、技法筛选；visual=包含颜色或色值指代，即使用户要求比较也先选visual；reset=清除条件。
materials只列问题所指材料ID，未指定则用当前材料。竹材=M04，木材=M05，陶瓷=M07。那木材呢=[M05]；它们/这两种=最近两种；这个材料用选中对象。材料目录：${data.materials.map(m=>m.id+'='+m.name).join('，')}。
语音可能含同音错字，结合语境与转写候选理解原意；不确定则clarify，不把未知材料或指标强行替换。
例：比较竹木碳排放 -> {"metric":"碳排放","operation":"unsupported","materials":["M04","M05"]}
例：显示宋代起源且用途属于建筑家居的技艺 -> {"metric":"current","operation":"filter","materials":[]}
例：那木材呢 -> {"metric":"current","operation":"explore","materials":["M05"]}`;
  const context={当前材料:body.current?.materials||[],最近材料:body.recentMaterials||[],选中:body.selection};
  if(body.message.length<=300&&body.speech?.alternatives?.length)context.语音候选=[...new Set(body.speech.alternatives.slice(0,5).map(a=>a.text).filter(t=>typeof t==='string'&&t.length<=300&&t!==body.message))];
  return [{role:'system',content:prompt},{role:'user',content:JSON.stringify(context)+'\n当前问题：'+body.message+'\n/no_think'}];
}
export function detailRequest(route,body,data,query){
  if(['filter','rank'].includes(route.operation)){
    const schema=objectSchema({filters:intentSchema(query,data).properties.filters,sort:{type:'string',enum:['current','asc','desc']},limit:{type:['integer','null']}});
    const prompt=`只抽取当前问题的筛选和排名，输出紧凑JSON，不换行不加空格，顺序filters,sort,limit。无筛选filters=[]；未要求排序sort=current，未要求排名limit=null。不能抄例子中无关条件。
filters每项{field,value}：use用途、province省份、technique技法、period时代、periodFrom开始时代、periodMode筛选方式、query检索词。起源于/出现于某时代：periodMode=exact；截至：cumulative；从宋到清起源：periodFrom=宋,period=清,periodMode=range。清除某条件value=null。前N名limit=N,sort=desc；最少N名sort=asc。
用途use：衣被服饰/器皿日用/书画典籍/建筑家居/礼仪宗教/陈设赏玩/流通与其他。
时代：${data.periods.map(p=>p.name).join('，')}。省份：${[...new Set(data.projects.map(p=>p.province))].join('，')}。技法：${[...new Set(data.projects.map(p=>p.techniqueCategory))].join('，')}。
宋代起源且用途属于建筑家居 -> {"filters":[{"field":"use","value":"建筑家居"},{"field":"period","value":"宋"},{"field":"periodMode","value":"exact"}],"sort":"current","limit":null}
收录技艺数前三 -> {"filters":[],"sort":"desc","limit":3}`;
    return {schema,messages:[{role:'system',content:prompt},{role:'user',content:'当前问题：'+body.message+'\n/no_think'}]};
  }
  if(route.operation==='visual'){
    const schema=objectSchema({operation:{type:'string',enum:['describe','compare']},materials:query.schema(data).properties.materials,ambiguous:{type:'boolean'}});
    const entries=[...new Set((body.visualRegistry||[]).map(r=>JSON.stringify({kind:r.kind,material:r.material||r.materials||null,hex:r.hex,name:r.name,relation:r.relation})))].map(s=>JSON.parse(s));
    return {schema,messages:[{role:'system',content:'从实际视觉注册表找出用户颜色对应的材料。输出JSON顺序operation,materials,ambiguous。用户要求把多种颜色对应的材料比较时operation=compare，否则describe。每个精确hex各自唯一对应一个材料就ambiguous=false，多个明确色值可以对应多种材料；同一材料重复记录不算歧义。单个颜色近似对应多种材料、没有匹配、relation技法/用途、截断样本而未点选则ambiguous=true。不能凭材料名称猜颜色，也不能把图表编码色当作材料本色。'},
      {role:'user',content:JSON.stringify({visual:entries,scope:body.visualScope,selection:body.selection})+'\n当前问题：'+body.message+'\n/no_think'}]};
  }
  return null;
}
export function buildIntent(route,detail){
  let action=route.operation;
  if(!['current','projectCount','originCount','firstPeriod','traits'].includes(route.metric))action='unsupported';
  if(action==='visual')action=detail?.ambiguous?'clarify':detail.operation;
  if(route.metric==='firstPeriod')action='rank';
  const history=action==='history'||(action==='compare'&&route.metric==='originCount');
  return {operation:history?(route.materials.length>1?'compare':'explore'):action==='filter'?'explore':action,
    materials:route.operation==='visual'&&!detail?.ambiguous?detail.materials:route.materials,
    view:history?'history':action==='rank'?'compare':'current',metric:history?'originCount':route.operation==='visual'&&!detail?.ambiguous?(action==='describe'?'traits':'current'):route.metric,
    filters:detail?.filters||[],sort:route.metric==='firstPeriod'?'asc':detail?.sort||'current',limit:detail?.limit??null};
}
export function parseModelJSON(content){
  // WebLLM prepends this empty Qwen3 marker when enable_thinking=false.
  return JSON.parse(content.replace(/^<think>\s*<\/think>\s*/,''));
}
export function executePatch(patch,body,query,data){
  query.validate(patch,intentSchema(query,data));
  const current=body.current||{},defaults=query.defaults(),action=patch.operation;
  const intent={...Object.fromEntries(Object.keys(defaults).filter(k=>!['analysisView','highlight'].includes(k)).map(k=>[k,current[k]??defaults[k]])),
    operation:({peak:'highlight',explain_period:'explore',rank:'explore',describe_selection:'describe'})[action]||action,
    materials:patch.materials,view:patch.view==='current'?(current.analysisView||(action==='compare'?'compare':current.view)||'map'):patch.view,
    metric:patch.metric==='current'?(current.metric||'projectCount'):patch.metric,sort:patch.sort==='current'?(current.sort||'desc'):patch.sort,
    topK:patch.limit??current.topK??null,targetMaterial:null,targetPeriod:null,targetProject:null,peak:action==='peak',question:''};
  const seen=new Set();
  for(const {field,value} of patch.filters){
    if(seen.has(field))throw Error('模型给同一条件提供了多个值，当前视图保持不变。');seen.add(field);
    query.validate(value,query.schema(data).properties[field],field);intent[field]=value;
  }
  if(action==='rank'){intent.view='compare';if(intent.metric==='originCount')intent.metric='projectCount';}
  if(action==='peak'){
    if(current.analysisView!=='history')return {applied:false,message:'当前没有历史数值曲线。请先展示某种材料的历史分布，再查看曲线最高点。'};
    intent.targetMaterial=patch.materials.length===1?patch.materials[0]:body.selection?.material||null;
    // A qualitative explanation may precede a peak request. Use the rendered chart's real axis.
    intent.metric='originCount';
  }
  if(action==='explain_period'){
    if(body.selection?.material){intent.materials=[body.selection.material];intent.targetMaterial=body.selection.material;}
    else if(!intent.materials.length)intent.materials=current.materials||[];
    intent.targetPeriod=body.selection?.period||body.hover?.period||intent.period;
    if(!intent.targetPeriod)return {applied:false,message:'请先在历史曲线上点选一个时期，再问这一时期的变化。'};
  }
  if(action==='describe_selection'){
    intent.targetProject=body.selection?.project||body.hover?.project||null;
    if(!intent.targetProject)return {applied:false,message:'请先点选具体技艺，再询问这个项目的特点。'};
  }
  if(action==='clarify')intent.question='请明确材料、时期或评价指标；如果指的是颜色或曲线，请先点击具体对象后再提问。';
  if(action==='unsupported')intent.question='现有数据库缺少此指标的统一可比数据，不能以收录技艺数替代。';
  if(action==='reset')Object.assign(intent,{metric:'projectCount',period:null,periodFrom:null,periodMode:'cumulative'});
  return query.execute(intent,data);
}

