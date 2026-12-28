// How things move. Every movement answers a change and ends by itself, nothing runs at rest.
import {quiet,present,set} from './draw.js';

export const ease='cubic-bezier(.22,.8,.3,1)';
export function play(n,frames,ms=260,more){
  if(quiet()||!n.isConnected||!n.getClientRects().length)return null;
  return n.animate(frames,{duration:ms,easing:ease,...more});
}
// Ends once, by the event or by the clock: a page that is not drawn gets no event. A cancelled one never ends.
export function done(way,fn){
  let over=false;
  const end=()=>{if(over||way.playState==='idle')return;over=true;fn()};
  way.onfinish=end;setTimeout(end,way.effect.getTiming().duration+60);
}
// Added to the place a part already has, so it never fights with its position.
const nudge=(n,x,y,ms,back)=>play(n,[{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],ms,{composite:'add',direction:back?'reverse':'normal'});
export function enter(n,x=0,y=8,ms=300){
  play(n,[{opacity:0,offset:0}],ms);
  nudge(n,x,y,ms);
}
// Shows or hides something. A new wish replaces the running one.
const leaving=new WeakMap();
export const isShown=n=>!n.hidden&&!leaving.has(n);
// Whoever shares the space with it may wrap the moment it takes or leaves its place.
export function reveal(n,on,{x=0,y=6,wrap=change=>change()}={}){
  if(isShown(n)===!!on)return false;
  leaving.get(n)?.cancel();leaving.delete(n);
  if(on){wrap(()=>{n.hidden=false});enter(n,x,y);return true}
  const gone=play(n,[{opacity:0,offset:1}],200,{fill:'forwards'}),end=()=>{leaving.delete(n);wrap(()=>{n.hidden=true})};
  if(!gone){end();return true}
  leaving.set(n,gone);
  done(gone,()=>{end();gone.cancel()});
  return true;
}

// Old content gives way to new content. Only the last wish is written.
const writes=new WeakMap();
export function swap(n,write,x=0,y=6){
  const running=writes.has(n),old=!n.hidden&&n.textContent;
  writes.set(n,write);
  if(running)return;
  const fill=()=>{const last=writes.get(n);writes.delete(n);last(n);enter(n,x,y)};
  const out=old&&play(n,[{opacity:0,offset:1}],130);
  if(out)done(out,fill);else fill();
}
// A line of text, hidden while it is empty.
const lines=new WeakMap();
export function say(n,text){
  const value=present(text)?String(text):'';
  if((lines.get(n)??n.textContent)===value)return false;
  lines.set(n,value);
  swap(n,()=>set(n,lines.get(n)));
  return true;
}

// Numbers run to their new value.
const rolls=new WeakMap(),at=new WeakMap();
export function roll(n,to,ms=420){
  const from=rolls.get(n)?.now??(n.textContent?at.get(n)??NaN:NaN),write=value=>{at.set(n,value);n.textContent=value.toLocaleString(document.documentElement.lang)};
  cancelAnimationFrame(rolls.get(n)?.frame);rolls.delete(n);
  if(quiet()||!Number.isFinite(from)||Math.abs(to-from)<2||!n.getClientRects().length){write(to);return}
  const run={now:from},start=performance.now();
  rolls.set(n,run);
  (function step(){
    const k=Math.min(1,(performance.now()-start)/ms),now=Math.round(from+(to-from)*(1-(1-k)**3));
    if(now!==run.now||k===1)write(run.now=now);
    if(k<1)run.frame=requestAnimationFrame(step);else rolls.delete(n);
  })();
}

// A class that marks a moment, for the styles to draw.
const moments=new WeakMap();
export function mark(n,name,ms){
  const all=moments.get(n)||{};moments.set(n,all);
  clearTimeout(all[name]);
  n.classList.remove(name);void n.offsetWidth;n.classList.add(name);
  all[name]=setTimeout(()=>n.classList.remove(name),ms);
}

// Follows a value that arrives ten times a second and moves on every frame until it is there.
export function follower(apply,pull=.09){
  let at=null,goal=0,frame=0,last=0;
  function step(time){
    const past=Math.min(50,time-last);last=time;
    at+=(goal-at)*(1-Math.exp(-past*pull/10));
    if(Math.abs(goal-at)<.05){at=goal;frame=0}else frame=requestAnimationFrame(step);
    apply(at);
  }
  return {
    to(value){
      goal=value;
      if(at===null||quiet()){at=value;apply(at);return}
      if(!frame){last=performance.now();frame=requestAnimationFrame(step)}
    },
    // Turns by whole circles are not seen.
    shift(by){if(at!==null)at+=by},
    stop(){cancelAnimationFrame(frame);frame=0;at=null}
  };
}

// Runs out from its present share while something waits.
export function drain(n,share,ms){
  for(const old of n.getAnimations())old.cancel();
  if(!quiet()&&ms>0)n.animate([{transform:`scaleY(${share})`},{transform:'scaleY(0)'}],{duration:ms,fill:'both'});
}

// Everything that changes its place during a change glides there.
export function glide(boxes,change){
  const before=boxes.map(box=>box.getBoundingClientRect());
  change();
  const ways=boxes.map((box,i)=>{
    const now=box.getBoundingClientRect(),then=before[i];
    if(!box.isConnected||!then.width||!now.width)return null;
    const x=then.left-now.left,y=then.top-now.top;
    if(Math.hypot(x,y)<2)return null;
    const unit=now.width/box.offsetWidth; // The part may be scaled itself.
    return play(box,[{transform:`translate(${x/unit}px,${y/unit}px)`},{transform:'translate(0,0)'}],380,{composite:'add'});
  });
  return Promise.allSettled(ways.map(way=>way?.finished));
}
