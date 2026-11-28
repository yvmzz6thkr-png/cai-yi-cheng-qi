import {executePatch} from './nlvi-intent.mjs';
let worker=null,ready=false,serial=0,progress=()=>{};
const pending=new Map();
export async function supported(){
  if(!isSecureContext || !navigator.gpu)return false;
  try{return Boolean(await navigator.gpu.requestAdapter());}catch{return false;}
}
export function cancel(){
  worker?.terminate();worker=null;ready=false;
  for(const {reject,timer} of pending.values()){clearTimeout(timer);reject(new DOMException('已停止免费 AI；下载缓存会保留。','AbortError'));}
  pending.clear();
}
function call(type,payload,timeout,onProgress){
  return new Promise((resolve,reject)=>{
    const id=++serial,timer=setTimeout(()=>{pending.delete(id);cancel();reject(Error(type==='load'?'模型下载超时，请检查模型下载站点连接后重试。':'设备分析超时。请缩短问题后重试。'));},timeout);
    pending.set(id,{resolve,reject,timer,onProgress});worker.postMessage({id,type,payload});
  });
}
export async function start(onProgress){
  if(ready)return;
  if(worker)throw Error('模型正在加载，请稍候。');
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('此浏览器无法使用 WebGPU。请用桌面版 Chrome 或 Edge，开启浏览器图形加速后再试。');
  progress=onProgress;
  worker=new Worker(new URL('./nlvi-local-worker.mjs',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{
    if(data.type==='progress'){progress(data);return;}
    const p=pending.get(data.id);if(!p)return;
    if(data.type==='stage'){p.onProgress?.(data.message);return;}
    clearTimeout(p.timer);pending.delete(data.id);
    if(data.error)p.reject(Error(data.error));else p.resolve(data.result);
  };
  worker.onerror=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('免费 AI 引擎启动失败，请刷新后重试。'));}pending.clear();cancel();};
  try{await call('load',{f16:adapter.features.has('shader-f16')},15*60*1000);ready=true;}
  catch(error){cancel();if(error.name==='AbortError')throw error;throw Error('免费模型未能加载：请检查模型下载网络、可用存储及浏览器图形加速。重试会优先读取缓存，原有图谱不受影响。');}
}
export async function parse(body,data,signal,onProgress){
  if(!ready)throw Error('请先点击“启用免费 AI”，完成一次模型下载。');
  if(signal.aborted)throw new DOMException('已取消','AbortError');
  const stop=()=>cancel();signal.addEventListener('abort',stop,{once:true});
  try{
    const patch=await call('parse',{body,data},300000,onProgress);
    if(signal.aborted)throw new DOMException('已取消','AbortError');
    return executePatch(patch,body,window.AtlasQuery,data);
  }finally{signal.removeEventListener('abort',stop);}
}
export const isReady=()=>ready;
