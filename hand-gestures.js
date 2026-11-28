(() => {
  'use strict';
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = v => Math.max(0, Math.min(1, v));
  function describe(points) {
    const palm = Math.max(.025, distance(points[5], points[17]));
    const extendedTips = [8, 12, 16, 20].filter(tip => distance(points[tip], points[0]) > distance(points[tip - 2], points[0]) * 1.16);
    const extended = extendedTips.length;
    const ratio = distance(points[4], points[8]) / palm;
    const canPinch = distance(points[8], points[5]) / palm > .55 || extended >= 2;
    return { points, palm, ratio, canPinch, extended, extendedTips, x: clamp(((1 - points[8].x) - .12) / .76), y: clamp((points[8].y - .1) / .78) };
  }
  function palmController({onPointer,onStatus,onOperation=()=>{},onHand=()=>{},canSelectSteps=()=>false}) {
    let smooth=null,closed=false,candidate=false,since=0,lastSeen=-Infinity,wrist=null,armed=false,lost=true,anchor=null,gripOffset={x:0,y:0};
    let okSince=null,okLastSeen=0,okDone=false,revision=0;
    let stepHold=null;
    const okDuration=1400,okGrace=120,stepDuration=450;
    const center=points=>[0,5,9,13,17].reduce((c,i)=>({x:c.x+points[i].x/5,y:c.y+points[i].y/5}),{x:0,y:0});
    const palmPoint=({x,y})=>({x:clamp(((1-x)-.18)/.64),y:clamp((y-.2)/.58)});
    function cancelOperation(){
      const pending=okSince!==null&&!okDone;okSince=null;okLastSeen=0;okDone=false;
      if(pending)onOperation({name:'ok',phase:'cancel',progress:0});
    }
    function cancelStep(){
      const pending=stepHold?.shown&&!stepHold.done;stepHold=null;
      if(pending)onOperation({name:'step',phase:'cancel'});
    }
    function reset(){
      revision++;cancelOperation();cancelStep();onHand(null);
      const visible=!lost,point=smooth||{x:.5,y:.5};
      smooth=null;closed=false;candidate=false;anchor=null;wrist=null;armed=false;lost=true;gripOffset={x:0,y:0};
      if(visible)onPointer({phase:'cancel',...point});
    }
    function process(landmarks,now){
      const hands=(landmarks||[]).filter(p=>p.length===21&&p.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y))).map(describe);
      if(!hands.length){if(!lost&&now-lastSeen>220){reset();onStatus('暂时看不到手 · 已释放，请张开手掌回到画面');}return;}
      lastSeen=now;lost=false;
      if(wrist)hands.sort((a,b)=>distance(a.points[0],wrist)-distance(b.points[0],wrist));
      const hand=hands[0];wrist=hand.points[0];const palm=center(hand.points);
      const raw=palmPoint(palm);
      const isOk=[12,16,20].every(tip=>hand.extendedTips.includes(tip))&&hand.ratio<(okSince===null?.34:.48);
      if(isOk){
        cancelStep();
        onHand(null);
        const stamp=revision;
        if(okSince===null){
          okSince=now;okDone=false;closed=false;candidate=false;armed=false;
          smooth={...raw};anchor=null;gripOffset={x:0,y:0};
          onPointer({phase:'cancel',...smooth,operation:'ok'});
          if(stamp!==revision)return;
        }
        okLastSeen=now;
        if(!okDone){
          const progress=clamp((now-okSince)/okDuration);
          if(progress===1)okDone=true;
          onOperation({name:'ok',phase:okDone?'complete':'progress',progress,...raw});
        }
        return;
      }
      if(okSince!==null){
        // A brief pose wobble must not interrupt a deliberate OK hold.
        if(now-okLastSeen<=okGrace)return;
        const stamp=revision;
        cancelOperation();
        if(stamp!==revision)return;
        closed=false;candidate=false;armed=false;anchor=null;
        if(lost)return;
      }
      const tips=[8,12,16,20];
      const number=canSelectSteps()&&hand.ratio>=.6&&hand.extended>=1&&hand.extended<=3
        &&tips.slice(0,hand.extended).every(tip=>hand.extendedTips.includes(tip))
        &&tips.slice(hand.extended).every(tip=>distance(hand.points[tip],hand.points[0])<=distance(hand.points[tip-2],hand.points[0])*1.03)
        ?hand.extended:0;
      if(number){
        if(stepHold?.number!==number||now-stepHold.last>220){
          cancelStep();stepHold={number,since:now,last:now,shown:false,done:false};
        }
        stepHold.last=now;
        if(stepHold.done||now-stepHold.since<150)return;
        if(!stepHold.shown){
          stepHold.shown=true;
          const stamp=revision;
          closed=false;candidate=false;armed=false;anchor=null;
          onHand(null);onPointer({phase:'cancel',...(smooth||raw)});
          if(stamp!==revision)return;
        }
        const progress=clamp((now-stepHold.since)/stepDuration);
        stepHold.done=progress===1;
        onOperation({name:'step',phase:stepHold.done?'complete':'progress',number,progress,...(smooth||raw)});
        return;
      }
      cancelStep();
      const next=closed?hand.extended<3:hand.extended<=1;
      if(hand.extended>=3)armed=true;
      if(candidate!==next){candidate=next;since=now;if(next&&smooth)anchor={...smooth};}
      // Hold the cursor in place while fingers curl; it resumes from this anchor.
      if(candidate===closed&&(closed||hand.extended>=3)){
        if(!smooth)smooth={...raw};
        else{const target=closed?{x:clamp(raw.x+gripOffset.x),y:clamp(raw.y+gripOffset.y)}:raw;const delta=distance(smooth,target),weight=delta>.05?.67:.32;smooth.x+=(target.x-smooth.x)*weight;smooth.y+=(target.y-smooth.y)*weight;}
      }
      if(!smooth)smooth={...raw};
      if(armed&&candidate!==closed&&now-since>=100){
        closed=candidate;
        if(closed&&anchor){smooth={...anchor};gripOffset={x:smooth.x-raw.x,y:smooth.y-raw.y};}
        onPointer({phase:closed?'down':'up',...smooth,pressed:closed,grip:true});
        if(!smooth)return;
      }
      const second=hand.extended>=3&&hand.ratio>=.48?hands.slice(1).find(other=>other.extended>=3&&other.ratio>=.48):null;
      onPointer({phase:'move',...smooth,palmX:raw.x,palmY:raw.y,secondPalm:second?palmPoint(center(second.points)):null,now,pressed:closed,grip:true,open:hand.extended>=3});
      onHand({points:hand.points,center:palm,point:{...smooth},pressed:closed});
      onStatus(closed?'握拳中 · 张掌后可继续':'张掌移动 · 握拳选中或拿稳工具');
    }
    return {process,reset,tick(now){if(now-lastSeen>220)process([],now);}};
  }
  window.HandGestureEngine = {
    describe,
    create({ onPointer, onScale, onPose, onStatus, onOperation, onHand, canSelectSteps, mode }) {
      if(mode==='palm')return palmController({onPointer,onStatus,onOperation,onHand,canSelectSteps});
      let smooth = null, pinching = false, candidate = null, candidateSince = 0, lastSeen = -Infinity;
      let pose = '', poseSince = 0, emittedPose = '', twoHands = null, primaryWrist = null;
      function release(cancelled = true) {
        if (cancelled) onPointer({ phase: 'cancel', ...(smooth || { x:.5,y:.5 }) });
        else if (pinching && smooth) onPointer({ phase:'up',...smooth });
        pinching = false; candidate = null;
        if (twoHands) onScale({ phase: 'end', ratio: 1 });
        twoHands = null; pose = ''; emittedPose = ''; smooth = null; primaryWrist = null;
      }
      function process(landmarks, now) {
        const valid = (landmarks || []).filter(points => points.length === 21 && points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
        if (!valid.length) {
          if (now - lastSeen > 180) { release(true); onStatus('未识别到手 · 请把整只手放入预览框'); }
          return;
        }
        lastSeen = now;
        let hands = valid.map(describe);
        if (primaryWrist) hands.sort((a, b) => distance(a.points[0], primaryWrist) - distance(b.points[0], primaryWrist));
        const hand = hands[0]; primaryWrist = hand.points[0];
        const isPinch = hand.canPinch && hand.ratio < (pinching ? .62 : .4);
        if (hands.length >= 2 && !isPinch && !pinching) {
          const span = distance(hands[0].points[9], hands[1].points[9]);
          if (!twoHands) { twoHands = Math.max(.06, span); onScale({ phase: 'start', ratio: 1 }); }
          onScale({ phase: 'move', ratio: Math.max(.4, Math.min(2.5, span / twoHands)) });
          onStatus('双手缩放 · 拉开或合拢双手');
          smooth = null; pose = ''; emittedPose = ''; return;
        }
        if (twoHands) { twoHands = null; onScale({ phase: 'end', ratio: 1 }); smooth = null; }
        if (!smooth) smooth = { x: hand.x, y: hand.y };
        else { smooth.x += (hand.x - smooth.x) * .44; smooth.y += (hand.y - smooth.y) * .44; }
        if (candidate !== isPinch) { candidate = isPinch; candidateSince = now; }
        if (candidate !== pinching && now - candidateSince >= 75) {
          pinching = candidate;
          onPointer({ phase: pinching ? 'down' : 'up', ...smooth });
        }
        // A button may change the station and reset tracking during pointer-up.
        if (!smooth) return;
        onPointer({ phase: 'move', pressed: pinching, ...smooth });
        onStatus(pinching ? '捏合中 · 移动拖拽，松开结束' : '食指定位 · 拇指与食指捏合按下');
        const nextPose = !pinching && !isPinch ? hand.extended >= 4 ? 'open' : hand.extended === 0 ? 'fist' : '' : '';
        if (pose !== nextPose) { pose = nextPose; poseSince = now; emittedPose = ''; }
        if (pose && pose !== emittedPose && now - poseSince > 750) { emittedPose = pose; onPose(pose); }
      }
      return { process, reset: () => release(true), tick(now) { if (now - lastSeen > 220) process([], now); } };
    }
  };
})();
