import {MLCEngine,prebuiltAppConfig} from './vendor/webllm-0.2.86.js';
import {intentSchema,intentMessages,routeSchema,detailRequest,buildIntent,parseModelJSON} from './nlvi-intent.mjs';
import './nlvi-core.js';

let engine,routeHistory=[],lastQuestion=null;
self.onmessage=async ({data:{id,type,payload}})=>{
  try{
    if(type==='load'){
      engine=new MLCEngine({initProgressCallback:p=>self.postMessage({type:'progress',progress:p.progress,text:p.text}),logLevel:'ERROR'});
      const modelId=`Qwen3-4B-q4${payload.f16?'f16':'f32'}_1-MLC`;
      const record=prebuiltAppConfig.model_list.find(m=>m.model_id===modelId);
      if(!record)throw Error('模型配置不可用。');
      // Keep the official version-matched model artifact. No third-party inference endpoint.
      await engine.reload(modelId,{context_window_size:4096,prefill_chunk_size:128});routeHistory=[];lastQuestion=null;
      self.postMessage({id,result:{modelId}});
    }else if(type==='parse'){
      if(!engine)throw Error('请先启用免费 AI。');
      const {body,data}=payload;
      const complete=async(messages,schema,remember=false)=>{
        // WebLLM reuses KV only when the explicit prior messages match; every new question carries current state.
        const reply=await engine.chat.completions.create({messages,temperature:0,max_tokens:300,
          response_format:{type:'json_object',schema:JSON.stringify(schema)},extra_body:{enable_thinking:false}});
        if(reply.choices[0]?.finish_reason==='length')throw Error('模型未生成完整指令');
        const value=parseModelJSON(reply.choices[0]?.message?.content||'');
        self.AtlasQuery.validate(value,schema);
        if(remember)routeHistory=[...messages.slice(1),{role:'assistant',content:reply.choices[0].message.content}];
        return value;
      };
      const messages=intentMessages(body,data);
      if(!body.history?.length||body.history.at(-2)?.content!==lastQuestion||routeHistory.length>=8||routeHistory.reduce((sum,m)=>sum+m.content.length,0)+messages[1].content.length>1800)routeHistory=[];
      messages.splice(1,0,...routeHistory);
      const route=await complete(messages,routeSchema(self.AtlasQuery,data),true);
      lastQuestion=body.message;
      const detail=detailRequest(route,body,data,self.AtlasQuery);
      if(detail)self.postMessage({id,type:'stage',message:route.operation==='visual'?'正在核对图表的实际配色…':'正在核对筛选、排序与排名条件…'});
      const result=buildIntent(route,detail?await complete(detail.messages,detail.schema):null);
      self.AtlasQuery.validate(result,intentSchema(self.AtlasQuery,data));
      const names=result.materials.map(material=>data.materials.find(m=>m.id===material)?.name).filter(Boolean);
      self.postMessage({id,type:'stage',message:['已理解为：'+(names.join('、')||'当前范围'),route.operation==='history'?'历史发展':route.operation==='filter'?'组合筛选':route.operation==='visual'?'当前图表颜色':route.operation==='unsupported'?'正在核对指标':route.operation==='clarify'?'需要澄清':'正在核对本站数据'].join(' · ')});
      self.postMessage({id,result});
    }else throw Error('未知模型操作。');
  }catch(error){routeHistory=[];lastQuestion=null;self.postMessage({id,error:type==='parse'?'本地模型未能生成有效指令。请缩短问题、明确材料或先点选图表对象，再重试；当前视图保持不变。':String(error.message||error)});}
};
