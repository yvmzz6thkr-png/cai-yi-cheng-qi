(() => {
  'use strict';
  const panel=document.querySelector('#nlviPanel'),input=panel?.querySelector('textarea'),form=panel?.querySelector('form');
  if(!form)return;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const tools=document.createElement('div');tools.className='nlvi-voice';
  tools.innerHTML='<button type="button" data-dictate aria-pressed="false" aria-describedby="nlviVoiceNote nlviVoiceStatus"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg><span>语音输入</span></button><button type="button" data-converse aria-pressed="false" aria-describedby="nlviVoiceNote nlviVoiceStatus">连续对话</button><button type="button" data-interrupt hidden>打断回答</button><span id="nlviVoiceStatus" role="status" aria-live="polite"></span><small id="nlviVoiceNote">连续对话：停顿后自动发送，回答后继续听。普通语音输入需确认发送。浏览器可能联网处理音频。</small>';
  form.querySelector('label').after(tools);
  const button=tools.querySelector('[data-dictate]'),label=button.querySelector('span'),status=tools.querySelector('[role=status]'),send=form.querySelector('[type=submit]'),converse=tools.querySelector('[data-converse]'),interrupt=tools.querySelector('[data-interrupt]');
  const synthesis=window.speechSynthesis;
  const autoEntry=new URLSearchParams(location.search).get('voice')==='1';
  const dock=document.createElement('aside');dock.className='nlvi-standby';dock.hidden=true;dock.setAttribute('aria-label','问图语音待命');
  dock.innerHTML='<i aria-hidden="true"></i><span role="status" aria-live="polite"></span><div><button type="button" data-standby-open aria-controls="nlviPanel">查看问图</button><button type="button" data-standby-toggle aria-pressed="false">开始待命</button></div>';
  document.body.append(dock);
  const dockStatus=dock.querySelector('[role=status]'),dockToggle=dock.querySelector('[data-standby-toggle]'),modelStatus=panel.querySelector('.nlvi-model-status');
  let session=null,dialog=false,standby=false,awaiting=false,utterance=null,retry=null,speakLimit=null,emptyTurns=0,launch=null,automatic=false,usePhrases=true;
  function renderDock(){
    dock.hidden=!panel.hidden||(!autoEntry&&!dialog);
    dock.dataset.phase=tools.dataset.phase||'idle';
    dockStatus.textContent=launch?.loading?'准备免费 AI（首次约 2.5 GB）· '+modelStatus.textContent:status.textContent||'语音尚未开始';
    dockToggle.textContent=dialog?'结束待命':'开始待命';dockToggle.setAttribute('aria-pressed',String(dialog));dockToggle.disabled=!dialog&&converse.disabled;
  }
  dock.querySelector('[data-standby-open]').onclick=()=>window.AtlasNLVI.openAsk();
  dockToggle.onclick=()=>{if(dialog)endDialog();else if(!dockToggle.disabled)startDialog(false);};
  function sync(){
    button.disabled=!Recognition||!isSecureContext||(!session&&(dialog||panel.getAttribute('aria-busy')==='true'));
    converse.disabled=!Recognition||!synthesis||!window.SpeechSynthesisUtterance||!isSecureContext||(!dialog&&(!!session||panel.getAttribute('aria-busy')==='true'));
    converse.setAttribute('aria-pressed',String(dialog));converse.textContent=dialog?'结束对话':'连续对话';
    panel.dataset.voiceConversation=String(dialog);interrupt.hidden=!utterance;
    renderDock();
  }
  function resume(delay=200){
    if(!dialog)return;
    if((panel.hidden&&!standby)||document.hidden){endDialog();return;}
    tools.dataset.phase='waiting';status.textContent=standby?'语音待命，正在接续聆听…':'轮到你了，正在接续聆听…';sync();
    clearTimeout(retry);retry=setTimeout(()=>{retry=null;if(dialog)begin(true);},delay);
  }
  function endDialog(message='连续对话已结束，麦克风已关闭。'){
    dialog=false;standby=false;launch=null;clearTimeout(retry);clearTimeout(speakLimit);retry=null;utterance=null;synthesis?.cancel();
    cancel(message);if(awaiting)document.dispatchEvent(new Event('nlvi-cancel-request'));awaiting=false;
    tools.dataset.phase='idle';status.textContent=message;sync();
  }
  function speak(message){
    if(!dialog)return;
    const spoken=message.replace(/统计单位为本数据库收录技艺项；[^\n]*/,'统计按本站收录，多材料可重复计数，不代表材料首次使用年代或产量。');
    const u=new SpeechSynthesisUtterance(spoken);utterance=u;u.lang='zh-CN';u.rate=1.08;
    const voice=synthesis.getVoices().find(v=>/^zh(-|_)/i.test(v.lang));if(voice)u.voice=voice;
    tools.dataset.phase='speaking';status.textContent='正在回答，播报结束后继续听。可点击“打断回答”。';sync();
    const done=()=>{if(utterance!==u)return;clearTimeout(speakLimit);utterance=null;sync();resume();};
    u.onend=done;u.onerror=e=>{if(utterance===u)endDialog(e.error==='not-allowed'?'浏览器阻止自动播报，请点一次“连续对话”启用声音。回答已保留。':'语音播报不可用，回答已显示。可重新开启对话或打字。');};
    // shortcut: browser speech may stall, stop the session if playback never finishes.
    speakLimit=setTimeout(()=>{if(utterance===u)endDialog('播报等待超时，已结束语音对话；回答仍保留在对话记录。');},120000);
    try{synthesis.speak(u);}catch{endDialog('无法启动语音播报，请检查系统语音设置。');}
  }
  interrupt.onclick=()=>{if(!utterance)return;utterance=null;clearTimeout(speakLimit);synthesis.cancel();sync();resume();};
  converse.onclick=()=>{
    if(dialog){endDialog();return;}
    if(!converse.disabled)startDialog(false);
  };
  async function startDialog(auto){
    if(dialog||converse.disabled)return;
    if(input.value.trim()){status.textContent=(panel.hidden?'请先查看问图：':'')+'输入框里有未发送的文字，请先发送或清空，再开启连续对话。';input.focus();return;}
    dialog=true;standby=panel.hidden;automatic=auto;emptyTurns=0;synthesis.cancel();const attempt={};launch=attempt;sync();
    tools.dataset.phase='preparing';status.textContent='正在请求麦克风权限；首次请在浏览器提示中选择“允许”。';
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('此浏览器无法请求麦克风，请用 HTTPS 下的桌面版 Chrome / Edge。');
      // Request permission before downloading the model; this probe never records or stores audio.
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(track=>track.stop());
      if(launch!==attempt)return;
      attempt.loading=true;status.textContent='已允许麦克风，正在自动准备免费 AI。首次下载约 2.5 GB，请等待进度。';
      const ready=await window.AtlasNLVI.prepareModel();
      if(launch!==attempt)return;
      if(!ready){endDialog('免费 AI 未能就绪：'+modelStatus.textContent+' 可重试或查看问图。');return;}
      launch=null;begin(true);
    }catch(error){
      if(launch!==attempt)return;
      const message=error.name==='NotAllowedError'?'麦克风未获允许；请在地址栏允许麦克风后重试。':error.name==='NotFoundError'?'未找到可用麦克风，请检查设备连接。':error.message||'无法准备语音对话，请重试。';
      endDialog(message);
    }
  }
  document.addEventListener('nlvi-request-start',()=>{
    if(!dialog)return;awaiting=true;cancel();clearTimeout(retry);retry=null;utterance=null;clearTimeout(speakLimit);synthesis.cancel();
    tools.dataset.phase='thinking';status.textContent='正在核对数据并更新图表，麦克风已暂停…';sync();
  });
  document.addEventListener('nlvi-request-end',e=>{
    if(!dialog||!awaiting)return;awaiting=false;
    if(e.detail.error||!e.detail.message){endDialog(e.detail.message||'分析已取消，连续对话已结束。');return;}
    speak(e.detail.message);
  });
  function text(s,interim=''){
    const room=Math.max(0,input.maxLength-s.prefix.length-s.suffix.length);
    return s.prefix+(s.final+interim).slice(0,room)+s.suffix;
  }
  function finish(s,message){
    if(session!==s)return;
    clearTimeout(s.limit);clearTimeout(s.watchdog);clearTimeout(s.silence);session=null;
    input.value=s.final?text(s):s.original;input.readOnly=s.readOnly;send.disabled=s.sendDisabled||panel.getAttribute('aria-busy')==='true';
    button.setAttribute('aria-pressed','false');tools.dataset.listening='false';tools.dataset.phase='idle';label.textContent='语音输入';
    status.textContent=message||(s.final?'已转为文字，请检查后发送。':'没有识别到完整语音，可以重试。');
    input.dispatchEvent(new Event('input',{bubbles:true}));sync();
  }
  function cancel(message='已停止语音输入，已识别文字保留。'){
    const s=session;if(!s)return;finish(s,message);try{s.recognition.abort();}catch{}
  }
  function stop(){
    const s=session;if(!s||s.stopping)return;s.stopping=true;label.textContent='正在结束…';
    status.textContent='正在完成识别，请稍候…';
    clearTimeout(s.silence);
    s.watchdog=setTimeout(()=>{if(s.auto)endDialog('语音服务未能结束识别，已停止对话。已识别文字保留，可手动发送。');else cancel('识别已结束，已识别文字保留。');},5000);
    try{s.recognition.stop();}catch{if(s.auto)endDialog('语音服务无法结束识别，已识别文字保留，可手动发送。');else cancel();}
  }
  button.onclick=()=>{if(session)stop();else if(!button.disabled)begin(false);};
  function begin(auto){
    if(session||panel.getAttribute('aria-busy')==='true')return;
    if(auto&&input.value.trim()){endDialog('检测到未发送的手动输入，已暂停连续对话，文字已保留。');return;}
    let recognition;try{recognition=new Recognition();}catch{if(auto)endDialog('浏览器无法启动语音识别，请改用键盘输入。');else status.textContent='浏览器无法启动语音识别，请改用键盘输入。';return;}
    const s={recognition,auto,original:input.value,prefix:auto?'':input.value.slice(0,input.selectionStart),suffix:auto?'':input.value.slice(input.selectionEnd),final:'',readOnly:input.readOnly,sendDisabled:send.disabled};
    session=s;recognition.lang='zh-CN';recognition.continuous=auto;recognition.interimResults=true;recognition.maxAlternatives=5;
    if(usePhrases&&'phrases' in recognition&&window.SpeechRecognitionPhrase){
      try{recognition.phrases=[...new Set([...(window.MATERIAL_DATA?.materials||[]).map(m=>m.name),...(window.MATERIAL_DATA?.projects||[]).map(p=>p.name),'竹材','木材','陶瓷'])].map(word=>new SpeechRecognitionPhrase(word,5));}catch{usePhrases=false;}
    }
    input.readOnly=true;send.disabled=true;button.setAttribute('aria-pressed','true');tools.dataset.listening='true';tools.dataset.phase='listening';label.textContent=auto?'这句说完了':'停止录音';status.textContent='正在请求麦克风，请允许浏览器使用…';sync();
    const pause=ms=>{clearTimeout(s.silence);if(auto&&!s.stopping&&!s.speaking&&(s.final||input.value))s.silence=setTimeout(stop,ms);};
    recognition.onstart=()=>{if(session===s){tools.dataset.phase='listening';status.textContent=standby?'语音待命 · 直接说出问题，自动打开问图。':auto?'正在聆听，说完停顿约 1 秒自动发送。':'正在聆听普通话，点击“停止录音”结束。';sync();}};
    recognition.onspeechstart=()=>{if(session===s){s.speaking=true;clearTimeout(s.silence);status.textContent='听到你在说话…';}};
    recognition.onspeechend=()=>{if(session===s){s.speaking=false;pause(900);}};
    recognition.onresult=event=>{
      if(session!==s)return;
      let final='',interim='';
      for(let i=0;i<event.results.length;i++){const r=event.results[i];if(r.isFinal)final+=r[0].transcript;else interim+=r[0].transcript;}
      s.final=final;input.value=text(s,interim);
      if(auto&&standby&&(final+interim).trim()){standby=false;window.AtlasNLVI.openAsk();}
      const last=event.results[event.results.length-1];
      s.candidates=[];
      if(last?.isFinal){const prefix=final.slice(0,final.length-last[0].transcript.length);s.candidates=Array.from(last).slice(0,5).map(r=>({text:(s.prefix+prefix+r.transcript+s.suffix).slice(0,input.maxLength),confidence:Number.isFinite(r.confidence)?r.confidence:null}));}
      status.textContent=interim?'正在识别：'+interim:(auto?'已识别，说完停顿即可发送。':'已识别，继续说话或停止录音。');
      // Browser speech activity plus transcript silence provides turn detection without a second microphone stream.
      pause(interim?1800:900);
      if((s.final+interim).length>input.maxLength-s.prefix.length-s.suffix.length){status.textContent='已达到输入字数上限，正在结束识别。';stop();}
    };
    recognition.onerror=event=>{
      const errors={'not-allowed':auto&&automatic?'浏览器阻止自动启动或麦克风未获允许；允许麦克风后，请点一次“'+(panel.hidden?'开始待命':'连续对话')+'”。':'麦克风权限被拒绝，请在浏览器地址栏允许麦克风后重试。','service-not-allowed':'浏览器语音服务不可用，请更换支持语音识别的浏览器或使用键盘。','audio-capture':'未找到可用麦克风，请检查设备连接。','network':'无法连接浏览器语音服务，请检查网络；仍可手动输入。','no-speech':'没有听到清晰语音，请靠近麦克风后重试。','language-not-supported':'当前浏览器语音服务不支持普通话，请使用键盘输入。','aborted':'语音输入已停止。'};
      if(session!==s)return;
      if(event.error==='phrases-not-supported'&&usePhrases){usePhrases=false;cancel('浏览器不支持专业词提示，已使用普通识别。');if(auto)resume();else{input.setSelectionRange(s.prefix.length,s.original.length-s.suffix.length);begin(false);}return;}
      const message=errors[event.error]||'语音识别未能完成，请重试或使用键盘输入。';
      if(auto){if(event.error==='no-speech'&&!s.final){finish(s,message);try{recognition.abort();}catch{}if(standby)resume(1000);else if(++emptyTurns>=3)endDialog('暂时没有听到语音，已自动结束对话。');else resume();return;}endDialog(message);}
      else{finish(s,message);try{recognition.abort();}catch{}}
    };
    recognition.onend=()=>{
      if(session!==s)return;finish(s);
      if(s.final.trim())document.dispatchEvent(new CustomEvent('nlvi-speech-transcript',{detail:{text:input.value.trim(),alternatives:s.candidates||[]}}));
      if(!auto||!dialog)return;
      if(!s.final.trim()){if(standby)resume(1000);else if(++emptyTurns>=3)endDialog('未识别到完整语音，已结束对话。可检查麦克风后重试。');else resume();return;}
      if(panel.hidden)window.AtlasNLVI.openAsk();standby=false;
      emptyTurns=0;input.value=text(s).trim();form.requestSubmit();
      if(!awaiting)endDialog('问题已保留在输入框，请启用 AI 后发送。');
    };
    s.limit=setTimeout(stop,60000);
    try{recognition.start();}catch{if(auto)endDialog('语音识别启动失败，请确认麦克风权限后重试。');else cancel('语音识别启动失败，请确认麦克风权限后重试。');}
  }
  // Never submit a partial transcript, or let a late recognition event overwrite a new draft.
  form.addEventListener('submit',e=>{if(session){e.preventDefault();e.stopImmediatePropagation();stop();}},true);
  input.addEventListener('keydown',e=>{if(session&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();stop();}},true);
  const leave=()=>{if(dialog)endDialog();else cancel();};
  panel.addEventListener('click',e=>{if(e.target.closest('[data-clear],[data-reset],[data-undo],[data-model-stop],.nlvi-examples button'))leave();},true);
  document.addEventListener('atlas-context-reset',leave);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});
  window.addEventListener('pagehide',leave);
  new MutationObserver(()=>{if(panel.hidden&&!standby)leave();else if(!panel.hidden){standby=false;if(panel.getAttribute('aria-busy')==='true')cancel();}sync();}).observe(panel,{attributes:true,attributeFilter:['hidden','aria-busy']});
  const dockObserver=new MutationObserver(renderDock);dockObserver.observe(status,{childList:true,subtree:true,characterData:true});dockObserver.observe(modelStatus,{childList:true,subtree:true,characterData:true});
  if(!Recognition)status.textContent='此浏览器不支持语音识别，仍可手动输入。';
  else if(!isSecureContext)status.textContent='语音输入需要 HTTPS 或本机 localhost。';
  sync();
  if(autoEntry){
    if(converse.disabled)status.textContent='此浏览器暂不能自动语音对话；可用桌面版 Chrome / Edge，原有文字与图表仍可使用。';
    else{
      const whenVisible=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',whenVisible);startDialog(true);};
      if(document.hidden)document.addEventListener('visibilitychange',whenVisible);else whenVisible();
    }
  }
})();
