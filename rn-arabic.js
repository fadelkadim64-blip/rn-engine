/* RN Arabic lesson engine v0.2.0-dev - generated file, do not edit by hand */
(function(){
'use strict';
/* elongation: a tatweel is added between two syllables whenever the letters join (as in activity 6) */
function elong(a){
  const strip=function(t){ return t.replace(/[\u064b-\u065f\u0670\u0640]/g,''); };
  const NC='\u0627\u0623\u0625\u0622\u0671\u062f\u0630\u0631\u0632\u0648\u0624\u0629\u0649\u0621';
  const jn=a.map(function(t,i){
    if(i>=a.length-1) return false;
    const b=strip(t), n=strip(a[i+1]);
    return !!b && !!n && NC.indexOf(b.charAt(b.length-1))<0 && n.charAt(0)!=='\u0621';
  });
  return a.map(function(t,i){ return (i>0&&jn[i-1]?'\u0640':'')+t+(jn[i]?'\u0640':''); });
}


/* ================= sound library: index.json + one file per sound id ================= */
function norm(s){
  s=s.normalize('NFC').replace(/\u0640/g,'').replace(/[\s\u060c\u061b\u061f.,!?:;]/g,'');
  const ORDER={0x651:0,0x64B:1,0x64C:2,0x64D:3,0x64E:4,0x64F:5,0x650:6,0x670:7,0x652:8};
  const isMark=function(ch){ const c=ch.charCodeAt(0); return (c>=0x64B&&c<=0x65F)||c===0x670; };
  const out=[]; let base='', marks=[];
  const flush=function(){ if(base){ marks.sort(function(a,b){ return (ORDER[a.charCodeAt(0)]===undefined?99:ORDER[a.charCodeAt(0)])-(ORDER[b.charCodeAt(0)]===undefined?99:ORDER[b.charCodeAt(0)]); }); out.push(base+marks.join('')); } base=''; marks=[]; };
  for(const ch of s){ if(isMark(ch)) marks.push(ch); else{ flush(); base=ch; } }
  flush(); return out.join('');
}
function idOf(p,t){ return p+'_'+Array.from(norm(t)).map(function(c){ return ('0000'+c.charCodeAt(0).toString(16)).slice(-4); }).join('_'); }
function dbg(){ if(window.__rnDbg) window.__rnDbg.apply(null,arguments); }
function undentStr(s){ if(s.indexOf('&')<0) return s; return s.replace(/&amp;(?=#)/g,'&').replace(/&#x([0-9a-fA-F]+);/g,function(m,h){ return String.fromCharCode(parseInt(h,16)); }).replace(/&#(\d+);/g,function(m,d){ return String.fromCharCode(+d); }); }
function undent(v){ if(typeof v==='string') return undentStr(v); if(Array.isArray(v)) return v.map(undent); if(v&&typeof v==='object'){ const o={}; Object.keys(v).forEach(function(k){ o[undentStr(k)]=undent(v[k]); }); return o; } return v; }
function fixText(root){ const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), L=[]; let n; while((n=w.nextNode())) if(/&#/.test(n.nodeValue)) L.push(n); L.forEach(function(t){ t.nodeValue=undentStr(t.nodeValue); }); }
const RNA=(function(){
  const base=(window.RN_AUDIO_BASE||'https://audio.rihlatnajah.com/'), beep=/[?&]beep=1/.test(location.search);
  let ctx=null, index=null, idxP=null, cur=null; const bufs={}, loading={};
  function getCtx(){ if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ dbg('no AudioContext'); } } return ctx; }
  function loadIndex(){ if(!idxP) idxP=fetch(base+'index.json').then(function(r){ if(!r.ok) throw new Error('index.json '+r.status); return r.json(); }).then(function(j){ index=j.files||{}; }).catch(function(e){ index={}; dbg('audio index: '+e); }); return idxP; }
  function fetchBuf(id){
    if(bufs[id]!==undefined) return Promise.resolve(); if(loading[id]) return loading[id];
    loading[id]=loadIndex().then(function(){
      const f=index[id]; if(!f){ bufs[id]=null; return; }
      return fetch(base+f).then(function(r){ if(!r.ok) throw new Error(f+' '+r.status); return r.arrayBuffer(); })
        .then(function(ab){ return new Promise(function(ok,no){ const c=getCtx(); if(!c) return no('no ctx'); c.decodeAudioData(ab,ok,no); }); })
        .then(function(b){ bufs[id]=b; });
    }).catch(function(e){ bufs[id]=null; dbg('audio '+id+': '+e); });
    return loading[id];
  }
  function guess(id){ return /^s_/.test(id)?700:(/^w_/.test(id)?900:(/^praise/.test(id)?1600:(/\.title$/.test(id)?3000:4000))); }
  return {
    preload:function(ids){ ids.forEach(function(id){ fetchBuf(id); }); },
    durMs:function(id){ const b=id&&bufs[id]; return b?b.duration*1000:guess(id||''); },
    stop:function(){ if(cur){ try{ cur.stop(); }catch(e){} cur=null; } },
    play:function(id){
      const c=getCtx(); if(!c) return; if(c.state==='suspended') c.resume();
      this.stop(); const b=bufs[id];
      try{
        if(b){ const s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0); cur=s; }
        else if(beep){ const o=c.createOscillator(), g=c.createGain(), d=Math.min(guess(id),600)/1000; o.frequency.value=/^s_/.test(id)?520:(/^w_/.test(id)?440:330); g.gain.setValueAtTime(.15,c.currentTime); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+d); cur=o; }
      }catch(e){ dbg('play '+id+': '+e); }
    }
  };
})();
function mkSprite(map){ return new Proxy({},{get:function(t,k){ return typeof k==='string'&&map[k]?[0,RNA.durMs(map[k])/1000]:undefined; }}); }
function mountSplit(root,ACT,IDX,LESSON,LID){
  let active=false; root.classList.add(ACT.skin==='feet'?'sk-feet':'sk-cards');
  const $id=function(id){ return root.querySelector('#'+id); };
  const WORDS=ACT.data.words.map(function(w,i){ return {id:'w'+(i+1), w:w.text, s:w.syllables}; });
  const KEYMAP={title:LID+'.'+ACT.id+'.title',doneM:'praise.m',doneF:'praise.f'};
  const WORD_DELAY=(ACT.data.wordDelayMs!=null?ACT.data.wordDelayMs:2000);
  const SPRITE=mkSprite(KEYMAP);
  function isFemale(){ return LESSON.isFemale(); }
  function celebrate(){ const f=isFemale(); play(f?'doneF':'doneM'); LESSON.praise(); LESSON.done(IDX); }
  function play(key){ if(!active) return; if(LESSON.alone() && key!=='title' && key!=='doneM' && key!=='doneF') return; if(KEYMAP[key]) RNA.play(KEYMAP[key]); }
  WORDS.forEach(function(d){ KEYMAP[d.id]=idOf('w',d.w); d.s.forEach(function(s,k){ KEYMAP[d.id+'s'+(k+1)]=idOf('s',s); }); });

const row = $id('row'), dots = $id('dots'),
      msg = $id('msg');
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]} return a };
let remaining = 0, justDragged = false;

function mkChip(o){
  const c=document.createElement('div'); c.className='chip'; c.textContent=o.d||o.t; c.dataset.s=o.t; c.dataset.d=o.d||o.t; c.dataset.id=o.id;
  c.addEventListener('pointerdown', e=>drag(e,c)); return c;
}
function pulse(el){ if(!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function start(){
  row.innerHTML=''; msg.textContent=''; remaining=0;
  WORDS.forEach((d,i)=>{
    const box=document.createElement('div'); box.className='word w'+(i%3); box.dataset.left=d.s.length; box.dataset.next=0; box.dataset.wid=d.id;
    const t=document.createElement('div'); t.className='title'; t.textContent=d.w;
    t.onclick=()=>{ if(justDragged) return; play(d.id); pulse(t); };
    const sl=document.createElement('div'); sl.className='slots';
    const mine=[], disp=elong(d.s);
    d.s.forEach((s,k)=>{
      const e=document.createElement('div'); e.className='slot'; e.dataset.exp=s; e.dataset.k=k; sl.appendChild(e);
      mine.push({t:s,d:disp[k],id:d.id+'s'+(k+1)}); remaining++;
    });
    const wb=document.createElement('div'); wb.className='wbank';
    shuffle(mine).forEach(o=>wb.appendChild(mkChip(o)));
    box.append(t, sl, wb); if(sl.children[0]) sl.children[0].classList.add('nxt'); row.appendChild(box);
  });
  dots.innerHTML='';
  WORDS.forEach((d,i)=>{ const o=document.createElement('div'); o.className='dot'; o.onclick=()=>goTo(i); dots.appendChild(o); });
  row.scrollLeft = 0; updateDots();
}
function goTo(i){ const b=row.children[i]; if(b) rowGo(row,b); }
function updateDots(){
  const r=row.getBoundingClientRect(), c=r.left+r.width/2; let best=0, bd=1e9;
  Array.prototype.forEach.call(row.children,(b,i)=>{ const q=b.getBoundingClientRect(), d=Math.abs(q.left+q.width/2-c); if(d<bd){bd=d;best=i;} });
  Array.prototype.forEach.call(dots.children,(o,i)=>o.classList.toggle('on',i===best));
}
row.addEventListener('scroll', function(){ requestAnimationFrame(updateDots); }, {passive:true});

/* drag a chip; the row auto-scrolls when the pointer is near its edges */
function drag(e, chip){
  e.preventDefault();
  const g=chip.cloneNode(true); g.classList.add('ghost'); root.appendChild(g);
  chip.classList.add('lift');
  row.style.scrollSnapType='none'; row.style.scrollBehavior='auto';
  const sx=e.clientX, sy=e.clientY; let x=sx, y=sy, hov=null, raf=0;
  const upd=()=>{
    g.style.left=x+'px'; g.style.top=y+'px';
    const s=slotAt(x,y);
    if(hov && hov!==s) hov.classList.remove('hover');
    hov=s; if(s) s.classList.add('hover');
  };
  const loop=()=>{
    const r=row.getBoundingClientRect(), edge=70; let d=0;
    if(x < r.left+edge) d = -Math.ceil((r.left+edge-x)/5);
    else if(x > r.right-edge) d = Math.ceil((x-(r.right-edge))/5);
    if(d) row.scrollLeft += d;
    upd(); raf=requestAnimationFrame(loop);
  };
  const move=ev=>{ x=ev.clientX; y=ev.clientY; };
  const up=ev=>{
    cancelAnimationFrame(raf);
    row.style.scrollSnapType=''; row.style.scrollBehavior='';
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    x=ev.clientX; y=ev.clientY;
    g.remove(); chip.classList.remove('lift');
    if(hov) hov.classList.remove('hover');
    const tap=Math.hypot(x-sx,y-sy)<8; const s=tap ? (function(){ const bx=chip.closest('.word'), nx=bx && bx.querySelectorAll('.slot')[+bx.dataset.next]; return nx && !nx.classList.contains('bad') ? nx : null; })() : slotAt(x,y); if(s) drop(chip,s);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  loop();
}
function slotAt(x,y){
  const el=document.elementFromPoint(x,y);
  const s=el && el.closest('.slot');
  return s && !s.classList.contains('ok') && !s.classList.contains('bad') ? s : null;
}
function drop(chip, slot){
  const s=chip.dataset.s;
  if(s===slot.dataset.exp && +slot.dataset.k===+slot.closest('.word').dataset.next){
    slot.textContent=chip.dataset.d||s; slot.classList.add('ok'); chip.remove();
    slot.classList.remove('nxt');
    { const bx=slot.closest('.word'); bx.dataset.next=+bx.dataset.next+1; const nx=bx.querySelectorAll('.slot')[+bx.dataset.next]; if(nx) nx.classList.add('nxt'); }
    play(chip.dataset.id);
    const box=slot.closest('.word');
    const sr=SPRITE[chip.dataset.id];
    const wait=Math.max(WORD_DELAY, (sr?(sr[1]-sr[0])*1000:0)+250);
    const wr=SPRITE[box.dataset.wid], wdur=wr?(wr[1]-wr[0])*1000:1000;
    const last=(--remaining===0);
    if(--box.dataset.left==0){
      box.classList.add('done');
      const idx=Array.prototype.indexOf.call(row.children, box);
      if(dots.children[idx]) dots.children[idx].classList.add('ok');
      setTimeout(function(){ play(box.dataset.wid); pulse(box.querySelector('.title')); }, wait);
      if(!last) setTimeout(function(){
        const nxt=Array.prototype.find.call(row.children,function(b){ return !b.classList.contains('done'); });
        if(nxt) rowGo(row,nxt);
      }, wait+wdur+600);
      if(last) setTimeout(celebrate, wait+wdur+400);
    }
  }else{
    slot.textContent=chip.dataset.d||s; slot.classList.add('bad');
    setTimeout(function(){ slot.textContent=''; slot.classList.remove('bad'); }, 900);
  }
}

/* mouse: drag the background of the row to scroll it */
row.addEventListener('pointerdown', e=>{
  if(e.pointerType!=='mouse' || e.target.closest('.chip')) return;
  const sx=e.clientX, sl=row.scrollLeft; let moved=false;
  row.style.scrollSnapType='none'; row.style.scrollBehavior='auto';
  const mv=ev=>{ if(Math.abs(ev.clientX-sx)>4) moved=true; row.scrollLeft = sl + (ev.clientX-sx); };
  const up=()=>{
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
    row.style.scrollSnapType=''; row.style.scrollBehavior='';
    if(moved){ justDragged=true; setTimeout(function(){ justDragged=false; }, 80); }
  };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
});

function readTitle(){ play('title'); pulse(root.querySelector('#head h1')); pulse($id('badge')); }
$id('head').onclick = readTitle;
start();
  const _rb=root.querySelector('.reset'); if(_rb) _rb.onclick=function(){ start(); };
  let _loaded=false; function loadOnce(){ if(_loaded) return; _loaded=true; RNA.preload(Object.keys(KEYMAP).map(function(k){ return KEYMAP[k]; })); }
  function stopAll(){ RNA.stop(); }
  return { load:loadOnce, stop:stopAll, setActive:function(v){ active=v; if(!v){ stopAll(); try{ if(typeof stopReading==='function') stopReading(); }catch(e){} } } };
}


function mountCompose(root,ACT,IDX,LESSON,LID){
  let active=false; root.classList.add(ACT.skin==='puzzle'?'sk-puzzle':'sk-feet');
  const $id=function(id){ return root.querySelector('#'+id); };
  const BOOTS=['#f6b92b','#e53935','#f6b92b','#2fa6dc'];
  const WORDS=ACT.data.words.map(function(w,i){ return {id:'w'+(i+1), boot:BOOTS[i%BOOTS.length], s:elong(w.syllables)}; });
  const KEYMAP={title:LID+'.'+ACT.id+'.title',doneM:'praise.m',doneF:'praise.f'};
  const WORD_DELAY=(ACT.data.wordDelayMs!=null?ACT.data.wordDelayMs:2000);
  const SPRITE=mkSprite(KEYMAP);
  function isFemale(){ return LESSON.isFemale(); }
  function celebrate(){ const f=isFemale(); play(f?'doneF':'doneM'); LESSON.praise(); LESSON.done(IDX); }
  function play(key){ if(!active) return; if(LESSON.alone() && key!=='title' && key!=='doneM' && key!=='doneF') return; if(KEYMAP[key]) RNA.play(KEYMAP[key]); }
  ACT.data.words.forEach(function(w,i){ const id='w'+(i+1); KEYMAP[id]=idOf('w',w.text); w.syllables.forEach(function(s,k){ KEYMAP[id+'s'+(k+1)]=idOf('s',s); }); });

/* ---- activity ---- */
const row=$id('row'), dots=$id('dots'), msg=$id('msg');
const shuffle=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]} return a };
let remaining=0, justDragged=false;

function pulse(el){ if(!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function wordOf(parts){ return parts.join('').replace(/\u0640/g,''); }
function showWord(box){
  const parts=box._parts, done=parts.length===box._n;
  let t=wordOf(parts);
  if(!done && parts.length && /\u0640$/.test(parts[parts.length-1])) t+='\u0640';
  box.querySelector('.aw').textContent=t;
}
function mkPiece(o,d){
  const c=document.createElement('div'); c.className='pc'; if(root.classList.contains('sk-puzzle')){ c.innerHTML="<svg viewBox='0 0 100 100' preserveAspectRatio='none'><path d='"+pieceP(o.k,d.s.length,false)+"'></path></svg><span class='t'></span>"; c.querySelector('.t').textContent=o.t; } else c.textContent=o.t;
  c.dataset.i=o.k; c.dataset.s=o.t; c.dataset.id=d.id+'s'+(o.k+1);
  c.addEventListener('pointerdown', e=>drag(e,c)); return c;
}
function start(){
  row.innerHTML=''; dots.innerHTML=''; msg.textContent=''; remaining=0;
  WORDS.forEach((d,i)=>{
    const box=document.createElement('div'); box.className='word w'+(i%3); box.style.setProperty('--boot',d.boot);
    box.dataset.next=0; box.dataset.wid=d.id; box._parts=[]; box._n=d.s.length; remaining+=d.s.length;
    const tray=document.createElement('div'); tray.className='tray';
    d.s.map((t,k)=>({t:t,k:k})).forEach(o=>tray.appendChild(mkPiece(o,d)));
    const ans=document.createElement('div'); ans.className='ans';
    const aw=document.createElement('div'); aw.className='aw';
    aw.onclick=()=>{ if(justDragged || !box.classList.contains('done')) return; play(d.id); pulse(aw); };
    ans.appendChild(aw); box.append(tray,ans); row.appendChild(box);
    const o=document.createElement('div'); o.className='dot'; o.onclick=()=>goTo(i); dots.appendChild(o);
  });
  row.scrollLeft=0; updateDots();
}
function goTo(i){ const b=row.children[i]; if(b) rowGo(row,b); }
function updateDots(){
  const r=row.getBoundingClientRect(), c=r.left+r.width/2; let best=0, bd=1e9;
  Array.prototype.forEach.call(row.children,(b,i)=>{ const q=b.getBoundingClientRect(), d=Math.abs(q.left+q.width/2-c); if(d<bd){bd=d;best=i;} });
  Array.prototype.forEach.call(dots.children,(o,i)=>o.classList.toggle('on',i===best));
}
row.addEventListener('scroll', function(){ requestAnimationFrame(updateDots); }, {passive:true});

/* drag a piece into the answer box (a tap works too); the row auto-scrolls near its edges */
function drag(e, chip){
  e.preventDefault();
  if(chip.classList.contains('used')) return;
  const g=chip.cloneNode(true); g.classList.add('ghost'); root.appendChild(g);
  chip.classList.add('lift');
  row.style.scrollSnapType='none'; row.style.scrollBehavior='auto';
  const sx=e.clientX, sy=e.clientY;
  let x=sx, y=sy, hov=null, raf=0;
  const upd=()=>{
    g.style.left=x+'px'; g.style.top=y+'px';
    const s=ansAt(x,y);
    if(hov && hov!==s) hov.classList.remove('hover');
    hov=s; if(s) s.classList.add('hover');
  };
  const loop=()=>{
    const r=row.getBoundingClientRect(), edge=70; let d=0;
    if(x<r.left+edge) d=-Math.ceil((r.left+edge-x)/5); else if(x>r.right-edge) d=Math.ceil((x-(r.right-edge))/5);
    if(d) row.scrollLeft+=d;
    upd(); raf=requestAnimationFrame(loop);
  };
  const move=ev=>{ x=ev.clientX; y=ev.clientY; };
  const up=ev=>{
    cancelAnimationFrame(raf);
    row.style.scrollSnapType=''; row.style.scrollBehavior='';
    window.removeEventListener('pointermove',move); window.removeEventListener('pointerup',up); window.removeEventListener('pointercancel',up);
    x=ev.clientX; y=ev.clientY;
    g.remove(); chip.classList.remove('lift');
    if(hov) hov.classList.remove('hover');
    const tap = Math.hypot(x-sx,y-sy)<8;
    const target = tap ? chip.closest('.word').querySelector('.ans') : ansAt(x,y);
    if(target) drop(chip,target);
  };
  window.addEventListener('pointermove',move); window.addEventListener('pointerup',up); window.addEventListener('pointercancel',up);
  loop();
}
function ansAt(x,y){
  const el=document.elementFromPoint(x,y), a=el && el.closest('.ans');
  return a && !a.parentNode.classList.contains('done') && !a.classList.contains('bad') ? a : null;
}
function wrong(chip, ans){
  chip.classList.add('bad'); ans.classList.add('bad');
  setTimeout(function(){ chip.classList.remove('bad'); ans.classList.remove('bad'); }, 900);
}
/* puzzle skin: when the word is complete the pieces slide together, their joints square off and they turn green */
function joinPieces(box){
  const tray=box.querySelector('.tray'), ps=tray.children, n=ps.length, cs=getComputedStyle(tray), gp=parseFloat(cs.columnGap||cs.gap)||14;
  tray.classList.add('joined');
  Array.prototype.forEach.call(ps,function(pc,i){ pc.style.transform='translateX('+((i-(n-1)/2)*gp)+'px)'; });
  setTimeout(function(){ Array.prototype.forEach.call(ps,function(pc,i){ const d=pc.querySelector('path'); if(d) d.setAttribute('d',pieceP(i,n,true)); }); },450);
}
function drop(chip, ans){
  const box=ans.parentNode, own=chip.closest('.word')===box;
  if(!own || +chip.dataset.i!==+box.dataset.next){ wrong(chip,ans); return; }
  box._parts.push(chip.dataset.s); box.dataset.next=box._parts.length;
  chip.classList.add('used'); showWord(box); play(chip.dataset.id); pulse(box.querySelector('.aw'));
  const sr=SPRITE[chip.dataset.id], wait=Math.max(WORD_DELAY,(sr?(sr[1]-sr[0])*1000:0)+250);
  const wr=SPRITE[box.dataset.wid], wdur=wr?(wr[1]-wr[0])*1000:1000;
  const last=(--remaining===0);
  if(box._parts.length===box._n){
    box.classList.add('done'); if(root.classList.contains('sk-puzzle')) joinPieces(box);
    const idx=Array.prototype.indexOf.call(row.children,box);
    if(dots.children[idx]) dots.children[idx].classList.add('ok');
    setTimeout(function(){ play(box.dataset.wid); pulse(box.querySelector('.aw')); }, wait);
    if(!last) setTimeout(function(){
      const nxt=Array.prototype.find.call(row.children,function(b){ return !b.classList.contains('done'); });
      if(nxt) rowGo(row,nxt);
    }, wait+wdur+600);
    else setTimeout(celebrate, wait+wdur+400);
  }
}

/* mouse: drag the background of the row to scroll it */
row.addEventListener('pointerdown', e=>{
  if(e.pointerType!=='mouse' || e.target.closest('.pc')) return;
  const sx=e.clientX, sl=row.scrollLeft; let moved=false;
  row.style.scrollSnapType='none'; row.style.scrollBehavior='auto';
  const mv=ev=>{ if(Math.abs(ev.clientX-sx)>4) moved=true; row.scrollLeft=sl+(ev.clientX-sx); };
  const up=()=>{
    window.removeEventListener('pointermove',mv); window.removeEventListener('pointerup',up);
    row.style.scrollSnapType=''; row.style.scrollBehavior='';
    if(moved){ justDragged=true; setTimeout(function(){ justDragged=false; },80); }
  };
  window.addEventListener('pointermove',mv); window.addEventListener('pointerup',up);
});

$id('head').onclick=function(){ play('title'); pulse(root.querySelector('#head h1')); pulse(root.querySelector('.badge')); };
start();
  const _rb=root.querySelector('.reset'); if(_rb) _rb.onclick=function(){ start(); };
  let _loaded=false; function loadOnce(){ if(_loaded) return; _loaded=true; RNA.preload(Object.keys(KEYMAP).map(function(k){ return KEYMAP[k]; })); }
  function stopAll(){ RNA.stop(); }
  return { load:loadOnce, stop:stopAll, setActive:function(v){ active=v; if(!v){ stopAll(); try{ if(typeof stopReading==='function') stopReading(); }catch(e){} } } };
}


function mountSpell(root,ACT,IDX,LESSON,LID){
  let active=false;
  const $id=function(id){ return root.querySelector('#'+id); };
  const D=ACT.data, ONSETS=D.onsets||{}, WORDS={}, SENTS=[], wid={};
  D.sentences.forEach(function(st){
    const arr=[]; st.words.forEach(function(w){ if(!wid[w]){ wid[w]='w'+(Object.keys(wid).length+1); WORDS[wid[w]]={t:w,s:(D.wordSyllables&&D.wordSyllables[w])||[w]}; } arr.push(wid[w]); });
    SENTS.push({w:arr,p:st.punct||''}); });
  const KEYMAP={title:LID+'.'+ACT.id+'.title',doneM:'praise.m',doneF:'praise.f'};
  const WORD_DELAY=(ACT.data.wordDelayMs!=null?ACT.data.wordDelayMs:2000);
  const SPRITE=mkSprite(KEYMAP);
  function isFemale(){ return LESSON.isFemale(); }
  function celebrate(){ const f=isFemale(); play(f?'doneF':'doneM'); LESSON.praise(); LESSON.done(IDX); }
  function play(key){ if(!active) return; if(LESSON.alone() && key!=='title' && key!=='doneM' && key!=='doneF') return; if(KEYMAP[key]) RNA.play(KEYMAP[key]); }
  SENTS.forEach(function(s,n){ KEYMAP['s'+(n+1)]=LID+'.'+ACT.id+'.s'+(n+1); });
  Object.keys(WORDS).forEach(function(id){ KEYMAP[id]=idOf('w',WORDS[id].t); WORDS[id].s.forEach(function(s,k){ KEYMAP[id+'s'+(k+1)]=idOf('s',s); }); });
  const dur=function(key){ return RNA.durMs(KEYMAP[key]); };
  function stopAudio(){ RNA.stop(); }

/* ---- state / ui ---- */
const $=id=>$id(id);
const textEl=$('text'), ov=$('ov'), pw=$('pw'), tilesEl=$('tiles'), bar=$('bar');
const btnsEl=root.querySelector('.btns'); btnsEl.innerHTML=''; SENTS.forEach(function(st,i){ const bt=document.createElement('button'); bt.className='rb'; bt.setAttribute('data-s',i); bt.textContent='\u0627\u0644\u0652\u062c\u064f\u0645\u0652\u0644\u064e\u0629\u064f '+arNum(i+1); btnsEl.appendChild(bt); });
const sBtns=Array.prototype.slice.call(root.querySelectorAll('.rb[data-s]'));
let mastered={}, readTimers=[], cur=null, sheetTimers=[], celebrated=false;
const TOTAL=SENTS.reduce(function(a,st){ return a+st.w.length; },0);
function pulse(el){ if(!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

function start(){
  stopReading(); closeSheet(true); mastered={}; celebrated=false;
  $('doneM').hidden=true; $('doneF').hidden=true;
  textEl.innerHTML='';
  SENTS.forEach((st,si)=>{
    st.w.forEach((id,k)=>{
      const t=document.createElement('span'); t.className='tok'; t.dataset.w=id; t.dataset.s=si; t.textContent=WORDS[id].t;
      t.dataset.t='t'+si+'_'+k; t.onclick=()=>onTok(t.dataset.t,id,t);
      if(k===st.w.length-1){ const nb=document.createElement('span'); nb.style.whiteSpace='nowrap'; nb.appendChild(t); const p=document.createElement('span'); p.className='punct'; p.textContent=st.p; nb.appendChild(p); textEl.appendChild(nb); } else textEl.appendChild(t);
      textEl.appendChild(document.createTextNode(' '));
    });
  });
  refresh(false);
}
function refresh(animate){
  const n=Object.keys(mastered).length;
  if(bar) bar.style.width=(n/TOTAL*100)+'%';
  function lastSentenceDone(){ if(!celebrated && Object.keys(mastered).length===TOTAL){ celebrated=true; setTimeout(celebrate,2000); } }
sBtns.forEach((b,i)=>{
    const ok=SENTS[i].w.every(function(id,k){ return mastered['t'+i+'_'+k]; }), was=b.classList.contains('ready');
    b.classList.toggle('ready',ok); if(ok && !was && animate) pulse(b);
  });
  
}
function onTok(key,id,t){
  stopReading();
  if(mastered[key]){ play(id); pulse(t); } else openSheet(key,id,t);
}
function masterWord(key){
  if(mastered[key]) return; mastered[key]=true;
  const t=textEl.querySelector('.tok[data-t="'+key+'"]'); if(t){ t.classList.add('ok'); pulse(t); }
  refresh(true);
}

/* ---- spelling sheet ---- */
/* jigsaw piece (RTL): tab on the left side, notch on the right side; inner corners are squared once joined */
function pieceD(i,n,joined){
  const R=16, rr=(!joined||i===0)?R:0, ll=(!joined||i===n-1)?R:0;
  let d='M '+ll+' 0 L '+(100-rr)+' 0';
  if(rr) d+=' A '+rr+' '+rr+' 0 0 1 100 '+rr;
  d+= i>0 ? ' L 100 43 A 10 10 0 1 0 100 57' : '';
  d+=' L 100 '+(100-rr);
  if(rr) d+=' A '+rr+' '+rr+' 0 0 1 '+(100-rr)+' 100';
  d+=' L '+ll+' 100';
  if(ll) d+=' A '+ll+' '+ll+' 0 0 1 0 '+(100-ll);
  d+= i<n-1 ? ' L 0 57 A 10 10 0 1 1 0 43' : '';
  d+=' L 0 '+ll;
  if(ll) d+=' A '+ll+' '+ll+' 0 0 1 '+ll+' 0';
  return d+' Z';
}
function openSheet(key,id,tokEl){
  closeSheet(true); if(ov.parentNode!==document.body){ ov.classList.add('rn-dlg','top'); document.body.appendChild(ov); }
  const w=WORDS[id], n=w.s.length, disp=elong(w.s); cur={key:key,id:id,next:0,done:false,busy:false,n:n,el:tokEl};
  pw.textContent=w.t; pw.className='pw'; tilesEl.innerHTML=''; tilesEl.className='tiles';
  w.s.forEach((s,k)=>{
    const b=document.createElement('button'); b.className='tile';
    b.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="'+pieceD(k,n,false)+'"></path></svg><span class="t"></span>';
    const tx=b.querySelector('.t'); tx.textContent=disp[k];
    b.onclick=()=>tapTile(k,b); tilesEl.appendChild(b);
  });
  tilesEl.children[0].classList.add('nxt'); ov.classList.add('show');
  tilesEl.style.gap='';
  /* the gap is wider than the tab depth (17% of a piece) so the pieces never overlap */
  const tw=Math.min(92,(tilesEl.clientWidth-16)/(n+0.25*(n-1)));
  tilesEl.style.gap=(0.25*tw)+'px'; tilesEl.dataset.gap=0.25*tw;
  Array.prototype.forEach.call(tilesEl.children,function(t){ t.style.width=tw+'px'; t.querySelector('.t').style.fontSize=Math.round(Math.min(40,tw*0.44))+'px'; });
  if(tokEl) tokEl.classList.add('sel');
  /* compact dialog centred over the words; the overlay layer blocks every other word */
  const sh0=ov.querySelector('.sheet'), tr=textEl.getBoundingClientRect(), h=sh0.offsetHeight;
  sh0.style.marginTop=Math.max(8, Math.min(window.innerHeight-h-8, tr.top+(tr.height-h)/2))+'px';
  document.body.style.overflow='hidden';
}
function tapTile(k,b){
  if(!cur || cur.busy || b.classList.contains('on')) return;
  if(k!==cur.next){ b.classList.add('bad'); setTimeout(function(){ b.classList.remove('bad'); },900); return; }
  b.classList.remove('nxt'); b.classList.add('on'); play(cur.id+'s'+(k+1)); cur.next++;
  if(cur.next<cur.n){ tilesEl.children[cur.next].classList.add('nxt'); return; }
  cur.busy=true; cur.done=true;
  const wait=Math.max(WORD_DELAY, dur(cur.id+'s'+(k+1))+250), id=cur.id;
  tilesEl.classList.add('joined'); const gp=parseFloat(tilesEl.dataset.gap)||0; Array.prototype.forEach.call(tilesEl.children,function(t,i){ t.style.transform='translateX('+((i-(cur.n-1)/2)*gp)+'px)'; });
  const nn=cur.n; sheetTimers.push(setTimeout(function(){
    Array.prototype.forEach.call(tilesEl.children,function(t,i){ const p=t.querySelector('path'); if(p) p.setAttribute('d',pieceD(i,nn,true)); });
  },450));
  pw.textContent=WORDS[id].t; pw.className='pw full'; pulse(pw);
  sheetTimers.push(setTimeout(function(){ play(id); pulse(pw); },wait));
  sheetTimers.push(setTimeout(function(){ closeSheet(false); },wait+dur(id)+700));
}
function closeSheet(silent){
  sheetTimers.forEach(clearTimeout); sheetTimers=[];
  if(cur && cur.done) masterWord(cur.key);
  if(cur && cur.el) cur.el.classList.remove('sel'); cur=null; ov.classList.remove('show'); document.body.style.overflow='';
}
$('x').onclick=function(){ closeSheet(false); stopAudio(); };
(function(){
  const g=ov.querySelector('.grab'), sh=ov.querySelector('.sheet'); if(!g||!sh) return;
  let y0=0, dy=0, drag=false;
  g.addEventListener('pointerdown',function(e){ drag=true; y0=e.clientY; dy=0; sh.style.animation='none'; try{ g.setPointerCapture(e.pointerId); }catch(_){} });
  g.addEventListener('pointermove',function(e){ if(!drag) return; dy=Math.max(0,e.clientY-y0); sh.style.transform='translateY('+dy+'px)'; });
  const end=function(){ if(!drag) return; drag=false; if(dy>90){ closeSheet(false); stopAudio(); } sh.style.transform=''; sh.style.animation=''; };
  g.addEventListener('pointerup',end); g.addEventListener('pointercancel',end);
})();



/* ---- reading with a moving highlight ---- */
function stopReading(){
  readTimers.forEach(clearTimeout); readTimers=[]; stopAudio();
  Array.prototype.forEach.call(textEl.querySelectorAll('.now'),t=>t.classList.remove('now'));
}
function playSentence(i,cb){
  stopReading();
  const key='s'+(i+1), toks=textEl.querySelectorAll('.tok[data-s="'+i+'"]'), d=dur(key), n=toks.length;
  const on=ONSETS[key] || Array.apply(null,Array(n)).map(function(_,k){ return k*WORD_STEP/1000; });
  play(key);
  Array.prototype.forEach.call(toks,function(t,k){
    readTimers.push(setTimeout(function(){
      Array.prototype.forEach.call(textEl.querySelectorAll('.now'),x=>x.classList.remove('now')); t.classList.add('now');
    },(on[k]||0)*1000));
  });
  readTimers.push(setTimeout(function(){
    Array.prototype.forEach.call(textEl.querySelectorAll('.now'),x=>x.classList.remove('now'));
    if(cb) cb();
  },d+150));
}
function lastSentenceDone(){ if(!celebrated && Object.keys(mastered).length===TOTAL){ celebrated=true; setTimeout(celebrate,2000); } }
sBtns.forEach((b,i)=>{ b.onclick=function(){ if(b.classList.contains('ready')) playSentence(i, i===SENTS.length-1 ? lastSentenceDone : null); }; });
$('head').onclick=function(){ stopReading(); play('title'); pulse($('ttl')); };
start();
  const _rb=root.querySelector('.reset'); if(_rb) _rb.onclick=function(){ start(); };
  let _loaded=false; function loadOnce(){ if(_loaded) return; _loaded=true; RNA.preload(Object.keys(KEYMAP).map(function(k){ return KEYMAP[k]; })); }
  function stopAll(){ RNA.stop(); }
  function detach(){ closeSheet(true); if(ov.parentNode===document.body) ov.remove(); document.body.style.overflow=''; }
  return { load:loadOnce, stop:function(){ stopAll(); detach(); }, setActive:function(v){ active=v; if(!v){ stopAll(); try{ if(typeof stopReading==='function') stopReading(); }catch(e){} } } };
}




/* ================= reading text (story): a page block, not an activity ================= */
const PAGE_T={reading:1};
/* equal time between two words while a sentence is read, whatever the number of words */
const WORD_STEP=650;
const AR_DIG='\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
function arNum(s){ return String(s).replace(/[0-9]/g,function(d){ return AR_DIG.charAt(+d); }); }
/* scroll only the horizontal row (never the lesson or the page) so the next card lines up like scroll-snap start */
function rowGo(row,el){ if(!row||!el) return; const rr=row.getBoundingClientRect(), er=el.getBoundingClientRect(), pad=20, rtl=getComputedStyle(row).direction==='rtl';
  const delta=rtl?(er.right-(rr.right-pad)):(er.left-(rr.left+pad)); row.scrollTo({left:row.scrollLeft+delta,behavior:'smooth'}); }
/* jigsaw piece (RTL): tab on the left side, notch on the right side; inner corners are squared once joined */
function pieceP(i,n,joined){
  const R=16, rr=(!joined||i===0)?R:0, ll=(!joined||i===n-1)?R:0;
  let d='M '+ll+' 0 L '+(100-rr)+' 0';
  if(rr) d+=' A '+rr+' '+rr+' 0 0 1 100 '+rr;
  d+= i>0 ? ' L 100 43 A 10 10 0 1 0 100 57' : '';
  d+=' L 100 '+(100-rr);
  if(rr) d+=' A '+rr+' '+rr+' 0 0 1 '+(100-rr)+' 100';
  d+=' L '+ll+' 100';
  if(ll) d+=' A '+ll+' '+ll+' 0 0 1 0 '+(100-ll);
  d+= i<n-1 ? ' L 0 57 A 10 10 0 1 1 0 43' : '';
  d+=' L 0 '+ll;
  if(ll) d+=' A '+ll+' '+ll+' 0 0 1 '+ll+' 0';
  return d+' Z';
}
function mountReading(root,ACT,IDX,LESSON,LID){
  const D=ACT.data||{}, KEYMAP={title:LID+'.'+ACT.id+'.title'};
  root.classList.add('story');
  const host=root.querySelector('#host'), head=root.querySelector('#head'), h=root.querySelector('.head h1'), ttl=D.title||ACT.instruction||'';
  const modeEl=root.querySelector('#rmode'), ov=root.querySelector('#ov'), pw=root.querySelector('#pw'), tilesEl=root.querySelector('#tiles');
  const WORD_DELAY=(D.wordDelayMs!=null?D.wordDelayMs:2000), SYL=D.wordSyllables||{};
  let spellMode=false, sp=null, spT=[], spLoaded=false, litT=[], curU=null;
  /* the sentence is coloured word by word while it is read, and stays coloured until another sentence is tapped */
  function clearLit(){ litT.forEach(clearTimeout); litT=[]; if(curU){ Array.prototype.forEach.call(curU.querySelectorAll('.rw.lit'),function(w){ w.classList.remove('lit'); }); curU=null; } }
  host.addEventListener('contextmenu',function(e){ e.preventDefault(); });   /* no right-click menu, so the pictures cannot be saved */
  if(h) h.textContent=ttl;
  if(head){ if(!ttl) head.style.display='none'; head.onclick=function(){ RNA.stop(); RNA.play(KEYMAP.title); }; }
  const pulse=function(el){ if(!el) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  function mk(u,key){
    KEYMAP[key]=LID+'.'+ACT.id+'.'+key;
    const us=document.createElement('span'); us.className='ru'+(u.style?' '+u.style:''); us.setAttribute('data-k',key);
    const ws=u.words||[];
    ws.forEach(function(w,k){
      const pu=(u.puncts?u.puncts[k]:(k===ws.length-1?u.punct:''))||'';
      const e=document.createElement('span'); e.className='rw'; e.textContent=w+pu; e.setAttribute('data-w',w);
      e.addEventListener('click',function(ev){ if(spellMode){ ev.stopPropagation(); openSpell(w); } });
      us.appendChild(e); if(k<ws.length-1) us.appendChild(document.createTextNode(' '));
    });
    us.addEventListener('click',function(){
      if(spellMode) return; clearLit(); RNA.stop(); curU=us;
      const ws=us.querySelectorAll('.rw'), step=(D.wordStepMs!=null?D.wordStepMs:WORD_STEP); RNA.play(KEYMAP[key]);
      Array.prototype.forEach.call(ws,function(w,k){ litT.push(setTimeout(function(){ w.classList.add('lit'); },Math.round(k*step))); });
    });
    return us;
  }
  let n=0;
  (D.blocks||[]).forEach(function(b){
    if(b.kind==='image'){ const im=document.createElement('img'); im.className='rimg'; im.src=b.src; im.alt=b.alt||''; im.draggable=false; im.addEventListener('contextmenu',function(e){ e.preventDefault(); }); host.appendChild(im); return; }
    const p=document.createElement('p'); p.className='rpara';
    (b.units||[]).forEach(function(u){ n++; p.appendChild(mk(u,'s'+n)); p.appendChild(document.createTextNode(' ')); });
    host.appendChild(p);
  });
  /* justification guard: a line whose words would be pulled too far apart is kept right-aligned (a forced break turns justify off for that line only) */
  let jT=0, jRO=null, jW=0;
  function fixJustify(){
    Array.prototype.forEach.call(host.querySelectorAll('.rpara'),function(p){
      Array.prototype.forEach.call(p.querySelectorAll('br.jb'),function(b){ b.remove(); });
      const ws=Array.prototype.slice.call(p.querySelectorAll('.rw'));
      if(ws.length<2) return;
      const lim=parseFloat(getComputedStyle(p).fontSize)*(D.maxGapEm!=null?D.maxGapEm:0.9), lines=[]; let cur=null, top=0;
      ws.forEach(function(w){ const rc=w.getBoundingClientRect(); if(cur===null||Math.abs(rc.top-top)>6){ cur=[]; lines.push(cur); top=rc.top; } cur.push({w:w,r:rc}); });
      lines.slice(0,-1).forEach(function(ln){
        if(ln.length<2) return; let gaps=0;
        for(let i=1;i<ln.length;i++) gaps+=Math.abs(ln[i-1].r.left-ln[i].r.right);
        if(gaps/(ln.length-1)>lim){ const last=ln[ln.length-1].w, br=document.createElement('br'); br.className='jb'; last.parentNode.insertBefore(br,last.nextSibling); }
      });
    });
  }
  function schedJ(){ clearTimeout(jT); jT=setTimeout(fixJustify,120); }
  if(window.ResizeObserver){ jRO=new ResizeObserver(function(){ const w=host.clientWidth; if(w!==jW){ jW=w; schedJ(); } }); jRO.observe(host); } else window.addEventListener('resize',schedJ);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(schedJ);
  requestAnimationFrame(fixJustify);
  /* ---- reading / spelling modes ---- */
  if(modeEl && D.spell!==false){
    modeEl.hidden=false;
    const bs=Array.prototype.slice.call(modeEl.querySelectorAll('button'));
    bs.forEach(function(b){ b.onclick=function(){
      spellMode=(b.getAttribute('data-m')==='s'); bs.forEach(function(x){ x.classList.toggle('on',x===b); });
      host.classList.toggle('spell',spellMode); clearLit(); RNA.stop(); closeSpell();
      if(spellMode&&!spLoaded){ spLoaded=true; const ids=[]; Array.prototype.forEach.call(host.querySelectorAll('.rw'),function(e){ const w=e.getAttribute('data-w'); ids.push(idOf('w',w)); (SYL[w]||[]).forEach(function(s){ ids.push(idOf('s',s)); }); }); RNA.preload(ids); }
    }; });
  }
  /* ---- syllable puzzle sheet (same behaviour as the spelling activity) ---- */
  function openSpell(w){
    closeSpell(); if(ov.parentNode!==document.body){ ov.classList.add('rn-dlg'); document.body.appendChild(ov); }
    const syl=(SYL[w]&&SYL[w].length)?SYL[w]:[w], cnt=syl.length, disp=elong(syl);
    sp={w:w,syl:syl,n:cnt,next:0,busy:false};
    pw.textContent=w; pw.className='pw'; tilesEl.innerHTML=''; tilesEl.className='tiles'; tilesEl.style.gap='';
    syl.forEach(function(s,k){
      const b=document.createElement('button'); b.className='tile';
      b.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="'+pieceP(k,cnt,false)+'"></path></svg><span class="t"></span>';
      b.querySelector('.t').textContent=disp[k]; b.onclick=function(){ tapTile(k,b); }; tilesEl.appendChild(b);
    });
    tilesEl.children[0].classList.add('nxt'); ov.classList.add('show'); document.body.style.overflow='hidden';
    const tw=Math.min(92,(tilesEl.clientWidth-16)/(cnt+0.25*(cnt-1)));
    tilesEl.style.gap=(0.25*tw)+'px'; tilesEl.dataset.gap=0.25*tw;
    Array.prototype.forEach.call(tilesEl.children,function(t){ t.style.width=tw+'px'; t.querySelector('.t').style.fontSize=Math.round(Math.min(40,tw*0.44))+'px'; });
    RNA.stop(); RNA.play(idOf('w',w));
  }
  function tapTile(k,b){
    if(!sp||sp.busy||b.classList.contains('on')) return;
    if(k!==sp.next){ b.classList.add('bad'); setTimeout(function(){ b.classList.remove('bad'); },900); return; }
    const sid=idOf('s',sp.syl[k]); b.classList.remove('nxt'); b.classList.add('on'); RNA.play(sid); sp.next++;
    if(sp.next<sp.n){ tilesEl.children[sp.next].classList.add('nxt'); return; }
    sp.busy=true; const cur=sp, wait=Math.max(WORD_DELAY,RNA.durMs(sid)+250), wid=idOf('w',cur.w);
    tilesEl.classList.add('joined'); const gp=parseFloat(tilesEl.dataset.gap)||0;
    Array.prototype.forEach.call(tilesEl.children,function(t,i){ t.style.transform='translateX('+((i-(cur.n-1)/2)*gp)+'px)'; });
    spT.push(setTimeout(function(){ Array.prototype.forEach.call(tilesEl.children,function(t,i){ const p=t.querySelector('path'); if(p) p.setAttribute('d',pieceP(i,cur.n,true)); }); },450));
    pw.className='pw full'; pulse(pw);
    spT.push(setTimeout(function(){ RNA.play(wid); pulse(pw); },wait));
    spT.push(setTimeout(function(){ closeSpell(); },wait+RNA.durMs(wid)+700));
  }
  function closeSpell(){ spT.forEach(clearTimeout); spT=[]; sp=null; if(ov) ov.classList.remove('show'); document.body.style.overflow=''; }
  if(ov){ const x=root.querySelector('#x'); if(x) x.onclick=function(){ closeSpell(); RNA.stop(); }; }
  let _loaded=false; function loadOnce(){ if(_loaded) return; _loaded=true; RNA.preload(Object.keys(KEYMAP).map(function(k){ return KEYMAP[k]; })); }
  return { load:loadOnce, stop:function(){ clearLit(); closeSpell(); RNA.stop(); clearTimeout(jT); if(jRO) jRO.disconnect(); window.removeEventListener('resize',schedJ); if(ov&&ov.parentNode===document.body) ov.remove(); }, setActive:function(){} };
}

/* ================= lesson shell: steps, stars, modes, praise ================= */
const MODS={split:mountSplit,compose:mountCompose,spellread:mountSpell,reading:mountReading}, CLS={split:'a5',compose:'a6',spellread:'a7',reading:'a8'};
const T={act:'\u0646\u064e\u0634\u064e\u0627\u0637\u064c',t:'\u0645\u064e\u0639\u064e \u0627\u0644\u0623\u064f\u0633\u0652\u062a\u064e\u0627\u0630\u0650',a:'\u0623\u064e\u0646\u064e\u0627 \u0648\u064e\u062d\u0652\u062f\u0650\u064a',lock:'\u0623\u064e\u0646\u0652\u0647\u0650 \u0627\u0644\u0646\u064e\u0651\u0634\u064e\u0627\u0637\u064e \u0627\u0644\u0633\u064e\u0651\u0627\u0628\u0650\u0642\u064e \u0623\u064e\u0648\u064e\u0651\u0644\u064b\u0627',bad:'\u062a\u064e\u0639\u064e\u0630\u064e\u0651\u0631\u064e \u062a\u064e\u062d\u0652\u0645\u0650\u064a\u0644\u064f \u0647\u064e\u0630\u064e\u0627 \u0627\u0644\u0646\u064e\u0651\u0634\u064e\u0627\u0637\u0650',unk:'\u0646\u064e\u0648\u0652\u0639\u064f \u0627\u0644\u0646\u064e\u0651\u0634\u064e\u0627\u0637\u0650 \u063a\u064e\u064a\u0652\u0631\u064f \u0645\u064e\u062f\u0652\u0639\u064f\u0648\u0645\u064d \u0641\u0650\u064a \u0647\u064e\u0630\u064e\u0627 \u0627\u0644\u0625\u0650\u0635\u0652\u062f\u064e\u0627\u0631\u0650'};
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
const TPL={"a5": "<div class=\"wrap\">\n  <div class=\"head\" id=\"head\"><h1>\u0627\u0650\u0642\u0652\u0631\u064e\u0623\u064f \u0627\u0644\u0652\u0643\u064e\u0644\u0650\u0645\u064e\u0627\u062a\u0650\u060c \u062b\u064f\u0645\u064e\u0651 \u0623\u064f\u062d\u064e\u0644\u0650\u0651\u0644\u064f\u0647\u064e\u0627 \u0625\u0650\u0644\u064e\u0649 \u0645\u064e\u0642\u064e\u0627\u0637\u0650\u0639\u0650\u0647\u064e\u0627</h1></div>\n  <div class=\"row\" id=\"row\"></div>\n  <div class=\"dots\" id=\"dots\"></div>\n  <div id=\"msg\"></div>\n  <button class=\"reset\">\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0646\u0634\u0627\u0637</button>\n</div>", "a6": "<div class=\"wrap\">\n  <div class=\"head\" id=\"head\"><h1>\u0623\u064f\u0631\u064e\u0643\u0650\u0651\u0628\u064f \u0645\u0650\u0646\u064e \u0627\u0644\u0652\u0645\u064e\u0642\u064e\u0627\u0637\u0650\u0639\u0650 \u0627\u0644\u062a\u064e\u0651\u0627\u0644\u0650\u064a\u064e\u0629\u0650 \u0643\u064e\u0644\u0650\u0645\u064e\u0627\u062a\u064d\u060c \u062b\u064f\u0645\u064e\u0651 \u0623\u064e\u0642\u0652\u0631\u064e\u0623\u064f\u0647\u064e\u0627:</h1></div>\n  <div class=\"row\" id=\"row\"></div>\n  <div class=\"dots\" id=\"dots\"></div>\n  <div id=\"msg\"></div>\n  <button class=\"reset\">\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0646\u0634\u0627\u0637</button>\n</div>", "a7": "<div class=\"wrap\">\n  <div class=\"head\" id=\"head\"><h1 id=\"ttl\">\u0623\u064e\u0642\u0652\u0631\u064e\u0623\u064f</h1></div>\n  <div class=\"text\" id=\"text\"></div>\n  <div class=\"btns\">\n    <button class=\"rb\" data-s=\"0\">\u0627\u0644\u0652\u062c\u064f\u0645\u0652\u0644\u064e\u0629\u064f \u0661</button>\n    <button class=\"rb\" data-s=\"1\">\u0627\u0644\u0652\u062c\u064f\u0645\u0652\u0644\u064e\u0629\u064f \u0662</button>\n    <button class=\"rb\" data-s=\"2\">\u0627\u0644\u0652\u062c\u064f\u0645\u0652\u0644\u064e\u0629\u064f \u0663</button>\n  </div>\n  <div class=\"done\" id=\"doneM\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u064e \u064a\u064e\u0627 \u0628\u064e\u0637\u064e\u0644\u064f</div>\n  <div class=\"done\" id=\"doneF\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u0650 \u064a\u064e\u0627 \u0634\u064e\u0637\u064f\u0648\u0631\u064e\u0629\u064f</div>\n  <button class=\"reset\">\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0646\u0634\u0627\u0637</button>\n</div>\n\n<div class=\"ov\" id=\"ov\"><div class=\"sheet\">\n  <div class=\"grab\" id=\"grab\"></div>\n  <button class=\"x\" id=\"x\" aria-label=\"close\"><svg viewBox=\"0 0 16 16\"><path d=\"M2.5 2.5l11 11M13.5 2.5l-11 11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg></button>\n  <div class=\"hint\">\u0627\u0650\u0636\u0652\u063a\u064e\u0637\u0652 \u0639\u064e\u0644\u064e\u0649 \u0627\u0644\u0652\u0645\u064e\u0642\u064e\u0627\u0637\u0650\u0639\u0650 \u0628\u0650\u0627\u0644\u062a\u064e\u0651\u0631\u0652\u062a\u0650\u064a\u0628\u0650</div>\n  <div class=\"pw\" id=\"pw\"></div>\n  <div class=\"tiles\" id=\"tiles\"></div>\n</div></div>", "a8": "<div class=\"pgw\">\n  <div class=\"head\" id=\"head\"><h1 id=\"ttl\"></h1></div>\n  <div class=\"rmode\" id=\"rmode\" hidden><button class=\"on\" data-m=\"r\">\u0642\u0650\u0631\u064e\u0627\u0621\u064e\u0629</button><button data-m=\"s\">\u062a\u064e\u0647\u064e\u062c\u0650\u0651\u064a</button></div>\n  <div id=\"host\"></div>\n</div>\n<div class=\"ov\" id=\"ov\"><div class=\"sheet\">\n  <button class=\"x\" id=\"x\" aria-label=\"close\"><svg viewBox=\"0 0 16 16\"><path d=\"M2.5 2.5l11 11M13.5 2.5l-11 11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/></svg></button>\n  <div class=\"hint\">\u0627\u0650\u0636\u0652\u063a\u064e\u0637\u0652 \u0639\u064e\u0644\u064e\u0649 \u0627\u0644\u0652\u0645\u064e\u0642\u064e\u0627\u0637\u0650\u0639\u0650 \u0628\u0650\u0627\u0644\u062a\u064e\u0651\u0631\u0652\u062a\u0650\u064a\u0628\u0650</div>\n  <div class=\"pw\" id=\"pw\"></div>\n  <div class=\"tiles\" id=\"tiles\"></div>\n</div></div>"};
function mountLesson(root,data){
  const LID=String(data.lessonId||'lesson'), KEY='lesson_progress_'+LID, ALL=data.activities||[], PAGE=ALL.filter(function(a){ return !!PAGE_T[a.type]; }), ACTS=ALL.filter(function(a){ return !PAGE_T[a.type]; }), N=ACTS.length;
  let mode='t', S=null;
  const grade=function(){ const p=new URLSearchParams(location.search).get('grade'); if(p) return p; const m=location.href.match(/[?&]grade=([^&#]*)/); return m?decodeURIComponent(m[1]):String(data.grade||''); };
  let selEl=null; const LESSON={ select:function(el){ if(selEl) selEl.classList.remove('sel'); selEl=el||null; if(selEl) selEl.classList.add('sel'); }, alone:function(){ return mode==='a'; }, isFemale:function(){ try{ const g=readGender(grade()); return g==='female'||g==='\u0623\u0646\u062b\u0649'; }catch(e){ return false; } },
    done:function(i){ if(S) S.done(i); }, praise:function(){ if(S) S.praise(); } };
  root.classList.add('lesson'); root.setAttribute('data-rn-ar','1'); if(PAGE.length) root.classList.add('has-story');
  root.innerHTML="<svg class=\"l-sprite\" width=\"0\" height=\"0\" aria-hidden=\"true\" focusable=\"false\"><defs>\n<linearGradient id=\"lg-gold\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffd54a\"/><stop offset=\"1\" stop-color=\"#ffb300\"/></linearGradient>\n<symbol id=\"bi-star\" viewBox=\"0 0 16 16\"><path d=\"M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z\"/></symbol>\n<symbol id=\"bi-lock\" viewBox=\"0 0 16 16\"><path d=\"M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2\"/></symbol>\n<symbol id=\"ic-up\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"12\" fill=\"#6a21e0\"/><path d=\"M6.5 14.5L12 9l5.5 5.5\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol>\n<symbol id=\"ic-lock\" viewBox=\"0 0 24 24\"><rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"3\"/><path d=\"M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5\"/><circle cx=\"12\" cy=\"15.5\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/></symbol>\n</defs></svg>"+PAGE.map(function(a,i){ return '<section class="pg '+(CLS[a.type]||'')+'" data-p="'+i+'">'+(TPL[CLS[a.type]]||'')+'</section>'; }).join('')+(N?'<div class="l-mode"><button class="on" data-m="t">'+T.t+'</button><button data-m="a">'+T.a+'</button></div><div class="l-steps">'+
    ACTS.map(function(a,i){ return '<button class="l-step" data-i="'+i+'"><span class="l-sw"><svg class="l-star" viewBox="0 0 16 16"><use href="#bi-star"/></svg></span><span>'+T.act+' '+esc(a.label||'')+'</span><span class="l-lkb"><svg viewBox="0 0 24 24"><use href="#ic-lock"/></svg></span><svg class="l-hand" viewBox="0 0 24 24"><use href="#ic-up"/></svg></button>'; }).join('')+
    '</div><div class="l-lock"></div>'+
    ACTS.map(function(a,i){ return '<section class="act '+(CLS[a.type]||'')+'" data-i="'+i+'" hidden>'+(TPL[CLS[a.type]]||'')+'</section>'; }).join(''):'')+"<div class=\"l-praise\" id=\"lpraise\" hidden><div class=\"l-pbox\"><div class=\"l-pstar\"><svg viewBox=\"0 0 16 16\"><use href=\"#bi-star\"/></svg></div>\n  <div class=\"l-ptxt\" id=\"praM\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u064e \u064a\u064e\u0627 \u0628\u064e\u0637\u064e\u0644\u064f</div>\n  <div class=\"l-ptxt\" id=\"praF\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u0650 \u064a\u064e\u0627 \u0634\u064e\u0637\u064f\u0648\u0631\u064e\u0629\u064f</div>\n</div></div>\n<div class=\"l-fin\" id=\"lfin\" hidden><div class=\"l-card\">\n  <div class=\"l-big\"><svg viewBox=\"0 0 16 16\"><use href=\"#bi-star\"/></svg></div>\n  <div class=\"l-msg\" id=\"finM\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u064e \u064a\u064e\u0627 \u0628\u064e\u0637\u064e\u0644\u064f! \u0623\u064e\u062a\u0652\u0645\u064e\u0645\u0652\u062a\u064e \u062c\u064e\u0645\u0650\u064a\u0639\u064e \u0627\u0644\u0652\u0623\u064e\u0646\u0652\u0634\u0650\u0637\u064e\u0629\u0650</div>\n  <div class=\"l-msg\" id=\"finF\" hidden>\u0623\u064e\u062d\u0652\u0633\u064e\u0646\u0652\u062a\u0650 \u064a\u064e\u0627 \u0634\u064e\u0637\u064f\u0648\u0631\u064e\u0629\u064f! \u0623\u064e\u062a\u0652\u0645\u064e\u0645\u0652\u062a\u0650 \u062c\u064e\u0645\u0650\u064a\u0639\u064e \u0627\u0644\u0652\u0623\u064e\u0646\u0652\u0634\u0650\u0637\u064e\u0629\u0650</div>\n  <button class=\"l-ok\" id=\"finOk\">\u062d\u064e\u0633\u064e\u0646\u064b\u0627</button>\n</div></div>";
  const q=function(s){ return root.querySelector(s); };
  const steps=Array.prototype.slice.call(root.querySelectorAll('.l-step')), secs=Array.prototype.slice.call(root.querySelectorAll('.act'));
  const fin=q('.l-fin'), lockEl=q('.l-lock'), pra=q('.l-praise'), api=[];
  let done={}, cur=0, lockT=0, praT=0;
  try{ done=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ done={}; }
  const save=function(){ try{ localStorage.setItem(KEY,JSON.stringify(done)); }catch(e){} };
  const unlocked=function(i){ return i===0||!!done[i]||!!done[i-1]; };
  function paint(){
    steps.forEach(function(b,i){
      const was=b.classList.contains('lock'), lk=!unlocked(i);
      b.classList.toggle('on',i===cur); b.classList.toggle('ok',!!done[i]); b.classList.toggle('lock',lk);
      if(was&&!lk){ b.classList.add('unlock'); setTimeout(function(){ b.classList.remove('unlock'); },900); }
    });
    let target=-1; for(let i=0;i<N;i++){ if(i!==cur&&unlocked(i)&&!done[i]){ target=i; break; } }
    steps.forEach(function(b,i){ b.classList.toggle('nudge',i===target); });
  }
  function show(i){
    if(!unlocked(i)){ steps[i].classList.remove('shake'); void steps[i].offsetWidth; steps[i].classList.add('shake'); lockEl.textContent=T.lock; clearTimeout(lockT); lockT=setTimeout(function(){ lockEl.textContent=''; },2200); return; }
    cur=i; secs.forEach(function(s,j){ s.hidden=(j!==i); });
    api.forEach(function(a,j){ if(a) a.setActive(j===i); });
    if(api[i]) api[i].load(); if(api[i+1]) setTimeout(function(){ api[i+1].load(); },1500);
    paint();
  }
  function burst(parent){
    const cols=['#ffc220','#d91c6e','#6a21e0','#2fb5e6','#22b573'];
    for(let k=0;k<18;k++){ const p=document.createElement('i'); p.className='l-pt'; const a=Math.random()*Math.PI*2, r=90+Math.random()*130;
      p.style.setProperty('--dx',(Math.cos(a)*r)+'px'); p.style.setProperty('--dy',(Math.sin(a)*r-30)+'px'); p.style.background=cols[k%cols.length]; p.style.animationDelay=(Math.random()*0.15)+'s';
      parent.appendChild(p); setTimeout(function(){ if(p.parentNode) p.parentNode.removeChild(p); },1500); }
  }
  function praise(){
    const f=LESSON.isFemale(), bx=pra.querySelector('.l-pbox');
    q('.l-ptxt[id=praM]').hidden=f; q('.l-ptxt[id=praF]').hidden=!f; pra.hidden=false; pra.classList.remove('out');
    bx.style.animation='none'; void bx.offsetWidth; bx.style.animation=''; burst(pra);
    clearTimeout(praT); praT=setTimeout(function(){ pra.classList.add('out'); setTimeout(function(){ pra.hidden=true; },350); },2800);
  }
  function finish(){ const f=LESSON.isFemale(); q('#finM').hidden=f; q('#finF').hidden=!f; fin.hidden=false; burst(fin); }
  pra.onclick=function(){ clearTimeout(praT); pra.hidden=true; };
  q('#finOk').onclick=function(){ fin.hidden=true; };
  ACTS.forEach(function(a,i){
    try{
      if(!MODS[a.type]){ secs[i].innerHTML='<p style="text-align:center;padding:24px;color:#e5484d">'+T.unk+'</p>'; return; }
      const h=secs[i].querySelector('.head h1'); if(h) h.textContent=a.instruction||'';
      api[i]=MODS[a.type](secs[i],a,i,LESSON,LID);
    }catch(e){ dbg('activity '+(i+1)+' failed: '+e); secs[i].innerHTML='<p style="text-align:center;padding:24px;color:#e5484d">'+T.bad+'</p>'; }
  });
  const papi=[]; PAGE.forEach(function(a,i){ const sec=root.querySelector('.pg[data-p="'+i+'"]'); try{ if(MODS[a.type]) papi[i]=MODS[a.type](sec,a,i,LESSON,LID); }catch(e){ dbg('page '+(i+1)+' failed: '+e); } });
  setTimeout(function(){ papi.forEach(function(a){ if(a) a.load(); }); },300);
  steps.forEach(function(b,i){ b.onclick=function(){ show(i); }; });
  const modeBtns=Array.prototype.slice.call(root.querySelectorAll('.l-mode button'));
  modeBtns.forEach(function(mb){ mb.onclick=function(){ mode=mb.getAttribute('data-m'); modeBtns.forEach(function(x){ x.classList.toggle('on',x===mb); }); api.forEach(function(a){ if(a&&a.stop) a.stop(); }); }; });
  S={ praise:praise, done:function(i){ if(done[i]) return; done[i]=true; save(); paint(); const w=steps[i].querySelector('.l-sw'); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); if(Object.keys(done).length===N) setTimeout(finish,3300); } };
  root.__rnStop=function(){ api.concat(papi).forEach(function(a){ if(a&&a.stop) a.stop(); }); RNA.stop(); };
  let first=0; while(first<N-1&&done[first]) first++;
  if(N) show(first);
}
function readGender(g){
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i); if(!key||key.indexOf('access_')!==0) continue;
    try{ const d=JSON.parse(localStorage.getItem(key)); if(!d||!d.expiry||d.expiry<=Date.now()) continue;
      if(g&&key.indexOf('access_'+g+'-')!==0&&String(d.grade)!==String(g)) continue;
      const x=String(d.gender||'').trim(); if(x) return x; }catch(e){}
  } return '';
}

/* ================= boot: find lesson containers, mount, clean up ================= */
function injectCss(){ if(document.getElementById('rn-style-ar')) return; const s=document.createElement('style'); s.id='rn-style-ar'; s.textContent="\n\n@font-face{font-family:'Uthman Naskh';src:local('KFGQPC Uthman Taha Naskh'),url('https://cdn.jsdelivr.net/gh/nuqayah/qpc-fonts@master/various-woff2/UthmanTN1%20Ver10.woff2') format('woff2');font-weight:normal;font-display:swap}\n.lesson{max-width:760px;margin:0 auto;font-family:'Uthman Naskh','Traditional Arabic',serif;color:#2b1e3d}\n.lesson *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.act{position:relative;font-family:'Uthman Naskh','Traditional Arabic',serif;color:#2b1e3d}\n.act[hidden]{display:none}\n.l-steps{display:flex;gap:10px;justify-content:center;padding:10px 16px 6px}\n.l-step{flex:1;max-width:150px;border:2px solid #e7e2ef;background:#fff;border-radius:16px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;font:400 18px 'Uthman Naskh','Traditional Arabic',serif;color:#6e6580;cursor:pointer;position:relative;transition:.25s}\n.l-step.on{border-color:#6a21e0;background:#f1e9fc;color:#6a21e0}\n.l-step.lock{opacity:.5}\n.l-step.lock::after{content:'\\1F512';position:absolute;top:3px;left:6px;font-size:12px}\n.l-step.shake{animation:lsh .4s}\n.l-sw{display:block;width:30px;height:30px;transition:.3s}\n.l-star{display:block;width:30px;height:30px;background:#d9d3e6;clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}\n.l-step.ok .l-star{background:linear-gradient(135deg,#ffd54a,#ffb300)}\n.l-step.ok .l-sw{filter:drop-shadow(0 0 6px rgba(255,194,32,.8))}\n.l-sw.pop{animation:lpop .7s ease}\n.l-lock{text-align:center;font:400 16px 'Uthman Naskh','Traditional Arabic',serif;color:#e5484d;min-height:28px}\n.l-step.nudge{border-color:#6a21e0;animation:lnudge 1.2s ease-in-out infinite}\n.l-step.nudge::before{content:'\\1F446';position:absolute;left:50%;bottom:-24px;margin-left:-10px;font-size:20px;animation:lhand 1s ease-in-out infinite}\n.l-praise{position:fixed;inset:0;z-index:1300;display:flex;align-items:center;justify-content:center;background:rgba(43,30,61,.35);transition:opacity .35s}\n.l-praise[hidden]{display:none}\n.l-praise.out{opacity:0}\n.l-pbox{position:relative;background:#fff;border-radius:30px;padding:22px 34px 24px;text-align:center;box-shadow:0 20px 50px rgba(43,30,61,.35);animation:lbounce .7s cubic-bezier(.2,1.5,.4,1)}\n.l-pstar{width:84px;height:84px;margin:0 auto 6px;filter:drop-shadow(0 0 14px rgba(255,194,32,.9));animation:lspin 1.4s ease-in-out infinite}\n.l-pstar i{display:block;width:100%;height:100%;background:linear-gradient(135deg,#ffd54a,#ffb300);clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}\n.l-ptxt{font:400 clamp(30px,8vw,40px) 'Uthman Naskh','Traditional Arabic',serif;color:#22b573;line-height:1.6}\n.l-ptxt[hidden]{display:none}\n.l-pt{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);animation:lburst 1.2s ease-out forwards;pointer-events:none}\n@keyframes lnudge{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(106,33,224,.45)}50%{transform:scale(1.07);box-shadow:0 0 0 8px rgba(106,33,224,0)}}\n@keyframes lhand{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}\n@keyframes lbounce{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}\n@keyframes lspin{0%,100%{transform:rotate(-8deg) scale(1)}50%{transform:rotate(8deg) scale(1.12)}}\n@keyframes lburst{0%{transform:translate(0,0) scale(.3) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1.1) rotate(300deg);opacity:0}}\n.l-fin{position:fixed;inset:0;background:rgba(43,30,61,.55);display:flex;align-items:center;justify-content:center;z-index:1200;padding:20px}\n.l-fin[hidden]{display:none}\n.l-card{background:#fff;border-radius:28px;padding:26px 22px;text-align:center;max-width:340px;width:100%;box-shadow:0 24px 50px rgba(43,30,61,.3)}\n.l-big{width:120px;height:120px;margin:0 auto 10px;filter:drop-shadow(0 0 16px rgba(255,194,32,.9));animation:lpop 1s ease}\n.l-big i{display:block;width:100%;height:100%;background:linear-gradient(135deg,#ffd54a,#ffb300);clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}\n.l-msg{font:400 clamp(24px,6vw,32px) 'Uthman Naskh','Traditional Arabic',serif;color:#22b573;line-height:1.7;margin-bottom:14px}\n.l-msg[hidden]{display:none}\n.l-ok{font:400 20px 'Uthman Naskh','Traditional Arabic',serif;padding:9px 30px;border:0;border-radius:12px;background:#6a21e0;color:#fff;cursor:pointer}\n.act.failed::before{content:'Error';display:block;text-align:center;color:#e5484d;padding:20px}\n@keyframes lpop{0%{transform:scale(.6)}50%{transform:scale(1.25)}100%{transform:scale(1)}}\n@keyframes lsh{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}\n.l-sprite{position:absolute;width:0;height:0;overflow:hidden}\n.l-star{background:none;clip-path:none;fill:#d9d3e6}\n.l-step.ok .l-star{background:none;fill:url(#lg-gold)}\n.l-step.lock::after{content:none}\n.l-lk{display:none;position:absolute;top:7px;left:8px;width:14px;height:14px;fill:#8a8199}\n.l-step.lock .l-lk{display:block}\n.l-step.nudge::before{content:none}\n.l-hand{display:none;position:absolute;left:50%;bottom:-27px;margin-left:-11px;width:22px;height:22px;animation:lhand 1s ease-in-out infinite}\n.l-step.nudge .l-hand{display:block}\n.l-big i,.l-pstar i{display:none}\n.l-big svg,.l-pstar svg{display:block;width:100%;height:100%;fill:url(#lg-gold)}\n.l-praise{background:transparent;pointer-events:none}\n.l-pbox{box-shadow:0 18px 44px rgba(43,30,61,.28)}\n.l-fin{background:radial-gradient(circle at 50% 38%,rgba(255,247,222,.97),rgba(241,233,252,.97))}\n.l-mode{display:flex;gap:4px;justify-content:center;width:max-content;max-width:100%;margin:6px auto 0;padding:4px;border-radius:16px;background:#f1e9fc}\n.l-mode button{font:400 17px 'Uthman Naskh','Traditional Arabic',serif;padding:6px 18px;border:0;border-radius:12px;background:transparent;color:#6e6580;cursor:pointer;transition:.25s}\n.l-mode button.on{background:linear-gradient(135deg,#6a21e0,#8b4ff0);color:#fff;box-shadow:0 3px 10px rgba(106,33,224,.3)}\n.l-step.lock{opacity:1;background:#faf8fe;border-style:dashed;border-color:#d9d0ee;color:#a79fba}\n.l-step.lock .l-star{opacity:.45}\n.l-lkb{display:none;position:absolute;top:-9px;left:-6px;width:26px;height:26px;border-radius:50%;background:#fff;border:1.5px solid #e4d9fb;box-shadow:0 3px 8px rgba(106,33,224,.22);align-items:center;justify-content:center;color:#7a3ae6}\n.l-lkb svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n.l-step.lock .l-lkb{display:flex}\n.l-step.unlock::after{content:'';position:absolute;inset:0;border-radius:14px;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.95) 50%,transparent 70%);background-size:250% 100%;animation:lshine .8s ease-out}\n@keyframes lshine{from{background-position:120% 0}to{background-position:-60% 0}}\n\n@keyframes pop{0%{transform:scale(1)}35%{transform:scale(1.14)}100%{transform:scale(1)}}\n@keyframes sh{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}\n@keyframes lup{from{transform:translateY(100%)}to{transform:translateY(0)}}\n.a5{--khatt:'Uthman Naskh','Traditional Arabic',serif;--ui:'Uthman Naskh','Traditional Arabic',serif;\n --bg:#f8f7ff;--card:#fff;--ink:#2b1e3d;--blue:#2fb5e6;--red:#e5484D;--ok:#22b573;--vio:#6a21e0}\n.a5 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.a5 .wrap{width:100%;max-width:700px;margin:0 auto;padding:0 0 10px;position:relative}\n.a5 .head{cursor:pointer;display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:6px 12px;padding:0 20px;margin-bottom:4px;user-select:none}\n.a5 .badge{background:transparent;color:var(--blue);border:3px solid var(--blue);border-radius:16px;padding:0 14px;font:400 clamp(20px,3vw,28px) var(--khatt);white-space:nowrap}\n.a5 .head h1{margin:0;color:var(--red);font:400 clamp(28px,7.5vw,40px) var(--khatt);line-height:1.9}\n.a5 .row{display:flex;flex-direction:row;gap:15px;overflow-x:auto;padding:10px 20px 25px;scroll-behavior:smooth;scroll-snap-type:x mandatory;scroll-padding-inline:20px;touch-action:pan-x pan-y;scrollbar-width:none;-ms-overflow-style:none}\n.a5 .row::-webkit-scrollbar{display:none}\n.a5 .word{flex:0 0 280px;scroll-snap-align:start;position:relative;border:2px solid;border-radius:18px;padding:12px 10px 14px;text-align:center;transition:.3s}\n.a5 .w0{background:#eaf7e6;border-color:#4cae6a}\n.a5 .w1{background:#fde7f0;border-color:#ef8fb2}\n.a5 .w2{background:#e6e8ea;border-color:#9aa4ab}\n.a5 .title{font:400 clamp(44px,7vw,68px) var(--khatt);line-height:1.7;cursor:pointer;user-select:none;color:#111}\n.a5 .slots{display:flex;gap:8px;justify-content:center;direction:rtl}\n.a5 .slot{flex:1;min-width:66px;max-width:104px;height:clamp(72px,14vw,96px);border:2px dashed #8aa;border-radius:14px;background:#ffffff90;display:flex;align-items:center;justify-content:center;font:400 clamp(28px,5vw,42px) var(--khatt);color:#111;transition:.2s}\n.a5 .slot.hover{background:#fff;border-color:var(--blue);transform:scale(1.06)}\n.a5 .slot.ok{border:2px solid var(--ok);background:#c4f0d3}\n.a5 .slot.bad{border:2px solid var(--red);background:#ffd0d3;color:var(--red);animation:sh .4s}\n.a5 .word.done{border-color:var(--ok)}\n.a5 .word.done::after{content:'\\2713';position:absolute;top:10px;left:12px;width:32px;height:32px;border-radius:50%;background:var(--ok);color:#fff;font:700 18px var(--ui);display:flex;align-items:center;justify-content:center;animation:pop .5s}\n.a5 .wbank:empty{display:none}\n.a5 .dots{display:flex;gap:9px;justify-content:center;margin:-8px 0 8px}\n.a5 .dot{width:10px;height:10px;border-radius:50%;background:#cfc8dd;cursor:pointer;transition:.3s}\n.a5 .dot.on{background:var(--vio);transform:scale(1.4)}\n.a5 .dot.ok{background:var(--ok)}\n.a5 .bank,.a5 .wbank{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;border-radius:16px;background:#6a21e01a;padding:12px;margin-top:14px;min-height:clamp(70px,10vw,100px)}\n.a5 .wbank{margin-top:12px;padding:8px;flex-wrap:nowrap;gap:8px;direction:rtl}\n.a5 .wbank .chip{flex:1;min-width:0;padding:.05em .15em;font-size:clamp(24px,5vw,38px)}\n.a5 .ghost{min-width:70px;padding:.05em .6em;flex:none}\n.a5 .chip{min-width:70px;text-align:center;padding:.05em .6em;font:400 clamp(30px,6vw,46px) var(--khatt);border:2px solid var(--vio);border-radius:14px;background:#fff;color:#111;box-shadow:0 4px 0 #6a21e055;cursor:grab;touch-action:none;user-select:none}\n.a5 .chip.lift{opacity:.25}\n.a5 .ghost{position:fixed;z-index:99;pointer-events:none;transform:translate(-50%,-60%) scale(1.12);box-shadow:0 10px 22px #0005}\n.a5 #msg{text-align:center;font:400 clamp(22px,3.4vw,34px) var(--khatt);color:var(--ok);min-height:1.8em;margin-top:6px}\n.a5 .reset{display:block;margin:0 auto;font:400 19px var(--khatt);padding:8px 24px;border:0;border-radius:12px;background:linear-gradient(135deg,#6a21e0,#8b4ff0);color:#fff;cursor:pointer}\n.a5 .pop{animation:pop .5s ease;display:inline-block}\n.a5 .title.pop{display:block}\n.a5 .head,.a5 .head *,.a5 .title,.a5 .chip,.a5 .slot,.a5 .dot{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;outline:none}\n.a5 .head ::selection,.a5 .title::selection,.a5 .head::selection{background:transparent;color:inherit}\n.a5 .slot.nxt{border-color:#2fb5e6;background:#fff;box-shadow:0 0 0 4px rgba(47,181,230,.28)}\n.a6{--khatt:'Uthman Naskh','Traditional Arabic',serif;--ui:'Uthman Naskh','Traditional Arabic',serif;--ink:#2b1e3d;--blue:#2fb5e6;--red:#e5484D;--ok:#22b573;--vio:#6a21e0;--green:#4cae6a}\n.a6 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.a6 .wrap{width:100%;max-width:700px;margin:0 auto;padding:0 0 10px;position:relative}\n.a6 .head{cursor:pointer;display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:6px 12px;padding:0 20px;margin-bottom:4px}\n.a6 .badge{background:transparent;color:var(--blue);border:3px solid var(--blue);border-radius:16px;padding:0 14px;font:400 clamp(20px,3vw,28px) var(--khatt);white-space:nowrap}\n.a6 .head h1{margin:0;color:var(--red);font:400 clamp(28px,7.5vw,40px) var(--khatt);line-height:1.9}\n.a6 .row{display:flex;flex-direction:row;gap:15px;overflow-x:auto;padding:10px 20px 25px;scroll-behavior:smooth;scroll-snap-type:x mandatory;scroll-padding-inline:20px;touch-action:pan-x pan-y;scrollbar-width:none;-ms-overflow-style:none}\n.a6 .row::-webkit-scrollbar{display:none}\n.a6 .word{flex:0 0 280px;scroll-snap-align:start;position:relative;border:2px solid;border-radius:18px;padding:16px 12px 14px;text-align:center;transition:.3s}\n.a6 .w0{background:#eaf7e6;border-color:#4cae6a}\n.a6 .w1{background:#fde7f0;border-color:#ef8fb2}\n.a6 .w2{background:#eef2f6;border-color:#9aa4ab}\n.a6 .word.done{border-color:var(--ok)}\n.a6 .word.done::after{content:'\\2713';position:absolute;top:10px;left:12px;width:32px;height:32px;border-radius:50%;background:var(--ok);color:#fff;font:700 18px var(--ui);display:flex;align-items:center;justify-content:center;animation:pop .5s}\n.a6 .tray{display:flex;gap:14px;justify-content:center;padding:4px 0 12px;direction:rtl}\n.a6 .pc{position:relative;flex:0 0 auto;width:72px;height:72px;margin-bottom:14px;border-radius:50%;border:3px solid var(--green);background:#fff;display:flex;align-items:center;justify-content:center;font:400 32px var(--khatt);color:#111;cursor:grab;touch-action:none;box-shadow:0 3px 0 #4cae6a40}\n.a6 .pc::before,.a6 .pc::after{content:'';position:absolute;bottom:-14px;width:23px;height:15px;background:var(--boot);border-radius:14px 5px 4px 6px}\n.a6 .pc::before{right:3px}\n.a6 .pc::after{left:3px}\n.a6 .pc.used{background:#c4f0d3;border-color:var(--ok);pointer-events:none;box-shadow:none}\n.a6 .pc.lift{opacity:.25}\n.a6 .pc.bad{border-color:var(--red);background:#ffd0d3;animation:sh .4s}\n.a6 .ghost{position:fixed;z-index:99;pointer-events:none;transform:translate(-50%,-60%) scale(1.12);box-shadow:0 10px 22px #0005}\n.a6 .ans{margin-top:4px;background:#fffbe6;border-radius:18px;min-height:112px;display:flex;align-items:center;justify-content:center;padding:10px 14px;transition:.2s}\n.a6 .ans.hover{background:#fff3b0;transform:scale(1.03)}\n.a6 .ans.bad{background:#ffd0d3;animation:sh .4s}\n.a6 .word.done .ans{background:#e3f8ea}\n.a6 .aw{min-width:72%;min-height:1.5em;border-bottom:2px solid #333;text-align:center;font:400 52px var(--khatt);line-height:1.5;color:#111;cursor:pointer}\n.a6 .dots{display:flex;gap:9px;justify-content:center;margin:-8px 0 8px}\n.a6 .dot{width:10px;height:10px;border-radius:50%;background:#cfc8dd;cursor:pointer;transition:.3s}\n.a6 .dot.on{background:var(--vio);transform:scale(1.4)}\n.a6 .dot.ok{background:var(--ok)}\n.a6 #msg{text-align:center;font:400 clamp(22px,3.4vw,34px) var(--khatt);color:var(--ok);min-height:1.8em;margin-top:6px}\n.a6 .reset{display:block;margin:0 auto;font:400 19px var(--khatt);padding:8px 24px;border:0;border-radius:12px;background:linear-gradient(135deg,#6a21e0,#8b4ff0);color:#fff;cursor:pointer}\n.a6 .pop{animation:pop .5s ease;display:inline-block}\n.a6 .aw.pop{display:block}\n.a6 .head,.a6 .head *,.a6 .aw,.a6 .pc,.a6 .dot{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:none}\n.a6 .head ::selection,.a6 .aw::selection{background:transparent}\n.a7{--khatt:'Uthman Naskh','Traditional Arabic',serif;--ui:'Uthman Naskh','Traditional Arabic',serif;--ink:#2b1e3d;--blue:#2fb5e6;--red:#e5484D;--ok:#22b573;--vio:#6a21e0}\n.a7 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.a7 .wrap{width:100%;max-width:700px;margin:0 auto;padding:0 20px 14px}\n.a7 .head{cursor:pointer;display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:6px 12px;margin-bottom:8px}\n.a7 .badge{border:3px solid var(--blue);color:var(--blue);border-radius:16px;padding:0 14px;font:400 clamp(20px,3vw,28px) var(--khatt);white-space:nowrap}\n.a7 .head h1{margin:0;color:var(--red);font:400 clamp(28px,7.5vw,40px) var(--khatt);line-height:1.9}\n.a7 .hintline{font:600 13px var(--ui);color:#8a8199;margin:0 0 8px}\n.a7 .prog{height:8px;border-radius:8px;background:#e7e2ef;overflow:hidden;margin-bottom:12px}\n.a7 .prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#22b573,#6fe0a8);transition:width .5s}\n.a7 .text{background:#fffdf3;border:2px solid #f0e2a8;border-radius:20px;padding:10px 16px;line-height:2.3;font:400 clamp(30px,8.4vw,46px) var(--khatt);color:#111;text-align:right}\n.a7 .tok{display:inline-block;padding:0 6px;border-radius:12px;color:#9a93a8;border-bottom:3px dashed #cfc8dd;cursor:pointer;transition:.25s}\n.a7 .tok.ok{color:#111;border-bottom:3px solid var(--ok)}\n.a7 .tok.now{background:#ffe98a;transform:scale(1.07);color:#111;border-bottom-color:var(--ok)}\n.a7 .punct{color:#111}\n.a7 .btns{display:flex;flex-wrap:nowrap;gap:6px;justify-content:center;margin:14px 0 6px}\n.a7 .rb{flex:1 1 0;min-width:0;white-space:nowrap;text-align:center;font:400 17px var(--khatt);padding:9px 2px;border-radius:14px;border:2px solid #cfc8dd;background:#f1eef6;color:#9a93a8;cursor:pointer}\n.a7 .rb::before{content:'\\1F512 '}\n.a7 .rb.ready{border-color:var(--vio);background:#fff;color:var(--vio)}\n.a7 .rb.ready::before{content:'\\25B6  '}\n.a7 .done{text-align:center;font:400 clamp(24px,4vw,34px) var(--khatt);color:var(--ok);margin-top:8px}\n.a7 .reset{display:block;margin:6px auto 0;font:400 19px var(--khatt);padding:7px 22px;border:0;border-radius:12px;background:#ece6f7;color:var(--vio);cursor:pointer}\n.a7 .ov{position:fixed;inset:0;background:rgba(43,30,61,.5);display:none;align-items:center;justify-content:center;z-index:999;padding:16px}\n.a7 .ov.show{display:flex}\n.a7 .sheet{position:relative;width:min(94vw,440px);background:#fff;border-radius:26px;padding:34px 18px 22px;text-align:center;box-shadow:0 24px 50px rgba(43,30,61,.3)}\n.a7 .x{position:absolute;top:8px;left:10px;width:36px;height:36px;border-radius:50%;border:0;background:#f1eef6;color:#6e6580;font:700 22px var(--ui);cursor:pointer}\n.a7 .hint{font:600 13px var(--ui);color:#8a8199}\n.a7 .pw{font:400 clamp(48px,13vw,66px) var(--khatt);line-height:1.6;color:#d6d0e0;min-height:1.6em;margin:2px 0 8px}\n.a7 .pw.full{color:#111}\n.a7 .tiles{display:flex;gap:10px;justify-content:center;direction:rtl;transition:gap .5s}\n.a7 .tiles.joined{gap:0}\n.a7 .tile{position:relative;display:flex;align-items:center;justify-content:center;flex:0 0 auto;aspect-ratio:1/1.05;padding:0;border:0;background:none;cursor:pointer;overflow:visible;-webkit-appearance:none}\n.a7 .tile:nth-child(4n+1){--c:#4cae6a}\n.a7 .tile:nth-child(4n+2){--c:#2fa6dc}\n.a7 .tile:nth-child(4n+3){--c:#e8559a}\n.a7 .tile:nth-child(4n+4){--c:#f0a21c}\n.a7 .tile svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.a7 .tile path{fill:var(--fill,#fff);stroke:var(--stroke,var(--c));stroke-width:2.5px;vector-effect:non-scaling-stroke;stroke-linejoin:round;transition:fill .25s,stroke .25s}\n.a7 .tile .t{position:relative;font:400 36px var(--khatt);color:#111;line-height:1;pointer-events:none}\n.a7 .tile.nxt svg{filter:drop-shadow(0 0 6px #ffd23f)}\n.a7 .tile.on{--fill:var(--c)}\n.a7 .tile.on .t{color:#fff}\n.a7 .tile.bad{--fill:#ffd0d3;--stroke:var(--red);animation:sh .4s}\n.a7 .tiles.joined{gap:0;filter:drop-shadow(0 0 9px rgba(34,181,115,.55))}\n.a7 .tiles.joined .tile{--fill:#e8f8ef;--stroke:#22b573}\n.a7 .tiles.joined .tile .t{color:#0b3d2a}\n.a7 .pop{animation:pop .5s ease}\n.a7 .head,.a7 .head *,.a7 .text,.a7 .tok,.a7 .tile,.a7 .rb{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:none}\n.a7 .ov{background:rgba(106,33,224,.08);align-items:flex-end;padding:0}\n.a7 .sheet{width:100%;max-width:520px;border-radius:28px 28px 0 0;padding:6px 18px calc(22px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 30px rgba(43,30,61,.18);animation:lup .28s cubic-bezier(.2,.9,.3,1)}\n.a7 .grab{height:22px;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:grab}\n.a7 .grab::before{content:'';width:44px;height:5px;border-radius:5px;background:#d9d3e6}\n.a7 .x{top:12px;left:12px;width:40px;height:40px;padding:0;display:flex;align-items:center;justify-content:center;line-height:0}\n.a7 .x svg{display:block;width:16px;height:16px}\n.a7 .tok.sel{background:#e9defc;border-bottom-color:#6a21e0;color:#111}\n.a7 .rb::before{content:'';display:inline-block;width:13px;height:13px;margin-inline-end:5px;vertical-align:-1px;background:currentColor;-webkit-mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2'/%3E%3C/svg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2'/%3E%3C/svg%3E\") center/contain no-repeat}\n.a7 .rb.ready::before{-webkit-mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2l10 6-10 6z'/%3E%3C/svg%3E\") center/contain no-repeat;mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2l10 6-10 6z'/%3E%3C/svg%3E\") center/contain no-repeat}\n.a7 .ov{padding:0 10px calc(10px + env(safe-area-inset-bottom,0px))}\n.a7 .sheet{border-radius:26px;padding:6px 18px 20px}\n.a7 .tile{transition:fill .25s,transform .5s ease}\n.a7 .tiles.joined{filter:none}\n.a7 .pw.pop{display:block}\n.a7 .ov{background:none;pointer-events:none}\n.a7 .sheet{pointer-events:auto;display:flex;flex-direction:column;justify-content:center;padding-top:34px}\n.a7 .grab{position:absolute;top:0;left:0;right:0}\n.a7 .pw{margin:10px 0 18px}\n.a7 .rb{border:2px dashed #d3cce2;background:#faf8fe;color:#a79fba}\n.a7 .rb::before{display:none}\n.a7 .rb.ready{border-style:solid;border-color:var(--vio);background:#fff;color:var(--vio)}\n.a7 .rb.ready::before{display:inline-block}\n"; s.textContent+="/* ===== glass theme (from the reference lesson page) ===== */\n.lesson{--v:#6a21e0;--ink:#2b1e3d;--glass:rgba(255,255,255,.58);--edge:rgba(255,255,255,.95);--sh:0 10px 30px rgba(74,35,150,.12),inset 0 1px 0 #fff;\n padding:12px 0 32px;min-height:90vh;color:var(--ink);\n background:radial-gradient(circle at 8% 6%,#c9b2ff 0,transparent 36%),radial-gradient(circle at 96% 30%,#ffc3dd 0,transparent 34%),radial-gradient(circle at 0 70%,#bfe3ff 0,transparent 38%),radial-gradient(circle at 90% 95%,#d5c2ff 0,transparent 36%),#f4f2fd}\n.lesson .l-mode,.lesson .l-step,.lesson .act .wrap>.head,.lesson .act .word,.lesson .a7 .text,.lesson .a5 .title,.lesson .l-pbox,.lesson .l-card,.lesson #msg:not(:empty),.lesson .a7 .done{\n background:var(--glass);border:1px solid var(--edge);box-shadow:var(--sh);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%)}\n.lesson .l-mode{border-radius:40px}\n.lesson .l-mode button{border-radius:30px}\n.lesson .l-mode button.on,.lesson .l-ok{background:var(--v);color:#fff;border:0;box-shadow:0 6px 16px #6a21e04d}\n.lesson .l-steps{padding-top:14px;padding-bottom:8px}\n.lesson .l-step{border-radius:20px;color:var(--v)}\n.lesson .l-step.on{background:#fffffff2;border:1px solid rgba(106,33,224,.5);color:var(--v);box-shadow:0 0 0 3px rgba(106,33,224,.09),0 10px 24px #6a21e026}\n.lesson .l-step.nudge{border-color:rgba(106,33,224,.55)}\n.lesson .l-step.on .l-star{fill:#ffc220;stroke:none}\n.lesson .l-step.lock{background:#ffffff59;border:1px solid var(--edge);color:#8d86a3}\n.lesson .act .wrap>.head{border-radius:24px;margin:4px 12px 14px;padding:2px 16px;justify-content:center;text-align:center}\n.lesson .act .head h1{color:var(--ink);font-size:clamp(25px,6.4vw,36px)}\n.lesson .act .word{border-radius:28px}\n.lesson .act .word.done{background:#e6f8efcc;border-color:#22b57366}\n.lesson .a5 .title{border-radius:20px;margin:0 8px 12px}\n.lesson .a5 .slot{border:1px solid var(--edge);border-radius:18px;background:rgba(255,255,255,.5);box-shadow:inset 0 2px 8px rgba(106,33,224,.12),0 1px 0 #fff}\n.lesson .a5 .slot.nxt{border:1px solid rgba(106,33,224,.55);background:#fff;box-shadow:0 0 0 4px #6a21e026}\n.lesson .a5 .slot.ok{border:1px solid #22b573;background:#dcf5e9}\n.lesson .a5 .slot.bad,.lesson .a6 .pc.bad{border:1px solid rgba(229,72,77,.7);background:#ffe3e5;box-shadow:0 0 0 3px rgba(229,72,77,.10)}\n.lesson .a5 .wbank{background:#6a21e012;border:1px solid var(--edge);border-radius:22px}\n.lesson .act .chip,.lesson .a6 .pc{background:#ffffffe6;color:var(--ink);border:1px solid #6a21e040;box-shadow:0 6px 14px #4a239626,inset 0 -3px 0 #6a21e01f}\n.lesson .act .chip{border-radius:18px}\n.lesson .act .chip:active{translate:0 2px}\n.lesson .a6 .pc::before,.lesson .a6 .pc::after{background:#8b6be8}\n.lesson .a6 .pc.used{background:#dcf5e9;border-color:#22b573}\n.lesson .a6 .ans{border:1px solid var(--edge);border-radius:22px;background:rgba(255,255,255,.5);box-shadow:inset 0 2px 8px rgba(106,33,224,.10),0 1px 0 #fff}\n.lesson .a6 .ans.hover{background:#fff3b0cc}\n.lesson .a6 .ans.bad{background:#ffe3e5}\n.lesson .act .dot{width:10px;height:10px;background:#6a21e033;border:0}\n.lesson .act .dot.on{background:var(--v);width:26px;border-radius:8px}\n.lesson .act .dot.ok{background:#22b573}\n.lesson .a7 .text{border-radius:28px}\n.lesson .a7 .tok{border:1px solid var(--edge);background:rgba(255,255,255,.4);border-radius:16px;padding:0 8px;color:#8d86a3;box-shadow:0 2px 8px rgba(74,35,150,.08)}\n.lesson .a7 .tok.ok{color:#111;border-color:rgba(34,181,115,.45);background:rgba(34,181,115,.10)}\n.lesson .a7 .tok.now{background:#ffe98acc;border-color:#ffd54a;color:#111}\n.lesson .a7 .tok.sel{background:#e9defccc;border-color:rgba(106,33,224,.45);color:#111}\n.lesson .a7 .prog{height:10px;background:#6a21e01a;border:0;margin-top:6px}\n.lesson .a7 .rb{border:1px solid var(--edge);background:rgba(255,255,255,.45);color:#a79fba;border-radius:18px}\n.lesson .a7 .rb.ready{background:#fffffff2;border:1px solid rgba(106,33,224,.45);color:var(--v);box-shadow:0 0 0 3px rgba(106,33,224,.08),0 8px 18px #6a21e01f}\n.lesson .act .reset{display:block;margin:14px auto 4px;background:var(--glass);color:var(--v);border:1px solid #6a21e040;border-radius:40px;box-shadow:var(--sh);padding:6px 30px}\n.lesson #msg:not(:empty),.lesson .a7 .done{border-radius:22px;margin:8px 16px}\n.lesson .l-pbox,.lesson .l-card{background:#ffffffe0}\n/* bigger syllables in activity 5 */\n.lesson .a5 .slot{height:96px;font-size:clamp(40px,12vw,56px);line-height:1.4}\n.lesson .a5 .wbank .chip,.lesson .a5 .ghost{font-size:clamp(40px,12vw,56px);line-height:1.5;padding:0 .1em}\n.lesson button:focus-visible{outline:3px solid var(--v);outline-offset:3px}\n@media (prefers-reduced-motion:reduce){.lesson *{animation:none!important;transition:none!important}}\n\n/* widths: instruction box 94%, words box 96% */\n.lesson .act .wrap>.head{width:94%;margin:4px auto 14px}\n.lesson .a7 .wrap{padding:0 0 14px}\n.lesson .a7 .text{width:96%;margin:0 auto;line-height:1.7;padding:10px 12px}\n.lesson .a7 .tok{line-height:1.7;margin:6px 2px}\n.lesson .a7 .btns{width:96%;margin:14px auto 6px;flex-wrap:wrap}\n.lesson .a7 .rb{flex:1 1 calc(33.333% - 6px)}\n.lesson .a7 .done{width:94%}\n/* reading page: glass title box */\n.lesson .pg .head{background:var(--glass);border:1px solid var(--edge);box-shadow:var(--sh);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);border-radius:24px;width:96%;margin:4px auto 14px;padding:2px 16px}\n.lesson .pg .head h1{color:var(--ink);font-size:clamp(25px,6.4vw,36px)}\n\n/* story lessons: a softer background and justified text */\n.lesson.has-story{background:radial-gradient(circle at 8% 4%,#ece6fa 0,transparent 38%),radial-gradient(circle at 98% 22%,#fdecf3 0,transparent 36%),radial-gradient(circle at 0 78%,#e8f2fb 0,transparent 40%),#fbfaff}\n.lesson .pg .rpara{text-align:justify;text-align-last:start}\n.lesson .pg .rimg{pointer-events:none;-webkit-user-drag:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}\n\n/* ===== activity skins ===== */\n/* split, skin \"feet\": a card pinned with a pin, syllables as circles with feet */\n.lesson .a5.sk-feet .row{padding-top:34px}\n.lesson .a5.sk-feet .word::before{content:'';position:absolute;top:-26px;left:50%;margin-left:-20px;width:40px;height:54px;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 54'%3E%3Cdefs%3E%3CradialGradient id='g' cx='35%' cy='30%' r='75%'%3E%3Cstop offset='0' stop-color='%23ff9a9a'/%3E%3Cstop offset='1' stop-color='%23d62839'/%3E%3C/radialGradient%3E%3C/defs%3E%3Cellipse cx='20' cy='51' rx='6' ry='2' fill='rgba(0,0,0,.2)'/%3E%3Cpath d='M19 26h2v22l-1 4-1-4z' fill='%23b4b4c0'/%3E%3Ccircle cx='20' cy='16' r='14' fill='url(%23g)'/%3E%3Cellipse cx='14.5' cy='10.5' rx='4.5' ry='3.2' fill='rgba(255,255,255,.55)'/%3E%3C/svg%3E\") center/contain no-repeat;z-index:3;pointer-events:none;filter:drop-shadow(0 4px 4px rgba(0,0,0,.18))}\n.lesson .a5.sk-feet .w0{--boot:#f6b92b}\n.lesson .a5.sk-feet .w1{--boot:#e53935}\n.lesson .a5.sk-feet .w2{--boot:#2fa6dc}\n.lesson .a5.sk-feet .wbank{flex-wrap:wrap;justify-content:center;gap:10px 12px;padding:10px 8px 6px}\n.lesson .a5.sk-feet .wbank .chip,.lesson .a5.sk-feet .ghost{flex:0 0 auto;position:relative;box-sizing:border-box;width:70px;height:70px;min-width:0;padding:0;margin-bottom:14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:clamp(26px,7.4vw,34px);line-height:1}\n.lesson .a5.sk-feet .chip::before,.lesson .a5.sk-feet .chip::after{content:'';position:absolute;bottom:-13px;width:22px;height:14px;background:var(--boot,#f6b92b);border-radius:12px 5px 4px 6px}\n.lesson .a5.sk-feet .chip::before{right:6px}\n.lesson .a5.sk-feet .chip::after{left:6px}\n/* compose, skin \"puzzle\": syllables as jigsaw pieces */\n.lesson .a6.sk-puzzle .tray{gap:14px}\n.lesson .a6.sk-puzzle .pc{position:relative;box-sizing:border-box;width:78px;height:82px;margin-bottom:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;overflow:visible;display:flex;align-items:center;justify-content:center}\n.lesson .a6.sk-puzzle .pc::before,.lesson .a6.sk-puzzle .pc::after{display:none}\n.lesson .a6.sk-puzzle .pc svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.lesson .a6.sk-puzzle .pc path{fill:#fff;stroke:var(--c,#6a21e0);stroke-width:1.5px;vector-effect:non-scaling-stroke;stroke-linejoin:round;transition:fill .25s,stroke .25s}\n.lesson .a6.sk-puzzle .pc .t{position:relative;font:400 30px var(--khatt);color:#111;line-height:1;pointer-events:none}\n.lesson .a6.sk-puzzle .pc:nth-child(4n+1){--c:#4cae6a}\n.lesson .a6.sk-puzzle .pc:nth-child(4n+2){--c:#2fa6dc}\n.lesson .a6.sk-puzzle .pc:nth-child(4n+3){--c:#e8559a}\n.lesson .a6.sk-puzzle .pc:nth-child(4n+4){--c:#f0a21c}\n.lesson .a6.sk-puzzle .pc.used path{fill:var(--c)}\n.lesson .a6.sk-puzzle .pc.used .t{color:#fff}\n.lesson .a6.sk-puzzle .pc.bad path{fill:#ffe3e5;stroke:#e5484d}\n.lesson .a6.sk-puzzle .ghost{box-shadow:none;filter:drop-shadow(0 10px 14px rgba(43,30,61,.3))}\n\n/* puzzle pieces merge once the word is complete (same look as the spelling dialog) */\n.lesson .a6.sk-puzzle .tray .pc{transition:transform .5s ease}\n.lesson .a6.sk-puzzle .tray.joined .pc path{fill:#e6f8ef;stroke:#22b573}\n.lesson .a6.sk-puzzle .tray.joined .pc .t{color:#0b3d2a}\n\n/* ===== reading text (story): free text, two modes ===== */\n.pg{--khatt:'Uthman Naskh','Traditional Arabic',serif;--ui:'Uthman Naskh','Traditional Arabic',serif;width:98%;margin:4px auto 16px;position:relative;font-family:var(--khatt);color:#2b1e3d}\n.pg *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.pg .head{display:block;text-align:center;cursor:pointer;margin:2px 0 8px}\n.pg .head h1{margin:0;text-align:center;color:#2b1e3d;font:400 clamp(25px,6.4vw,36px) var(--khatt);line-height:1.8}\n.pg .ru{cursor:pointer}\n.pg .rw{display:inline-block;padding:0 4px;margin:4px 1px;border:1px solid transparent;border-radius:14px;line-height:1.5;transition:color .25s,background .25s,border-color .25s,box-shadow .25s}\n.pg .rw.lit{color:#d6336c;background:linear-gradient(135deg,rgba(255,214,233,.7),rgba(255,255,255,.6));border-color:rgba(255,255,255,.95);box-shadow:0 4px 14px rgba(214,51,108,.16),inset 0 1px 0 #fff;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}\n.pg .rmode{display:flex;gap:4px;justify-content:center;width:max-content;max-width:100%;margin:0 auto 12px;padding:4px;border-radius:40px;background:rgba(255,255,255,.58);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);border:1px solid rgba(255,255,255,.95);box-shadow:0 10px 30px rgba(74,35,150,.12),inset 0 1px 0 #fff}\n.pg .rmode[hidden]{display:none}\n.pg .rmode button{font:400 19px var(--khatt);padding:7px 24px;border:0;border-radius:30px;background:transparent;color:#6e6580;cursor:pointer}\n.pg .rmode button.on{background:#6a21e0;color:#fff;box-shadow:0 6px 16px #6a21e04d}\n.pg .rpara{margin:0 0 14px;font:400 clamp(26px,7vw,40px) var(--khatt);line-height:1.5;color:#2b1e3d;text-align:right}\n.pg .ru.red{color:#d92d4b}\n.pg .ru.blue{color:#1f6fd1}\n.pg .rimg{display:block;max-width:100%;margin:0 auto 14px;border-radius:24px;border:1px solid rgba(255,255,255,.95);box-shadow:0 10px 30px rgba(74,35,150,.14)}\n.pg .ov{display:none}\n.pg .spell .rw{cursor:pointer;border-color:rgba(255,255,255,.95);background:rgba(255,255,255,.4);box-shadow:0 2px 8px rgba(74,35,150,.08)}\n.pg .spell .ru{cursor:default}\n.pg .head,.pg .head *,.pg .ru,.pg .rmode button{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:none}\n.rn-dlg .tiles{display:flex;gap:10px;justify-content:center;direction:rtl;transition:gap .5s}\n.rn-dlg .tiles.joined{gap:0}\n.rn-dlg .tile{position:relative;display:flex;align-items:center;justify-content:center;flex:0 0 auto;aspect-ratio:1/1.05;padding:0;border:0;background:none;cursor:pointer;overflow:visible;-webkit-appearance:none}\n.rn-dlg .tile:nth-child(4n+1){--c:#4cae6a}\n.rn-dlg .tile:nth-child(4n+2){--c:#2fa6dc}\n.rn-dlg .tile:nth-child(4n+3){--c:#e8559a}\n.rn-dlg .tile:nth-child(4n+4){--c:#f0a21c}\n.rn-dlg .tile svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.rn-dlg .tile path{fill:var(--fill,#fff);stroke:var(--stroke,var(--c));stroke-width:2.5px;vector-effect:non-scaling-stroke;stroke-linejoin:round;transition:fill .25s,stroke .25s}\n.rn-dlg .tile .t{position:relative;font:400 36px var(--khatt);color:#111;line-height:1;pointer-events:none}\n.rn-dlg .tile.nxt svg{filter:drop-shadow(0 0 6px #ffd23f)}\n.rn-dlg .tile.on{--fill:var(--c)}\n.rn-dlg .tile.on .t{color:#fff}\n.rn-dlg .tile.bad{--fill:#ffd0d3;--stroke:var(--red);animation:sh .4s}\n.rn-dlg .tiles.joined{gap:0;filter:drop-shadow(0 0 9px rgba(34,181,115,.55))}\n.rn-dlg .tiles.joined .tile{--fill:#e8f8ef;--stroke:#22b573}\n.rn-dlg .tiles.joined .tile .t{color:#0b3d2a}\n.rn-dlg .tile{transition:fill .25s,transform .5s ease}\n.rn-dlg .tiles.joined{filter:none}\n\n/* ===== dialog of the syllable puzzle: moved under <body> when opened, so it is always centred on the screen ===== */\n.rn-dlg{--khatt:'Uthman Naskh','Traditional Arabic',serif;--ui:'Uthman Naskh','Traditional Arabic',serif;--v:#6a21e0;--edge:rgba(255,255,255,.95);--red:#e5484d;--ok:#22b573;position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:0 10px;background:#2b1e3d4d;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);touch-action:none;overflow:hidden;overscroll-behavior:contain;direction:rtl;font-family:var(--khatt)}\n.rn-dlg.show{display:flex}\n.rn-dlg.top{align-items:flex-start}\n.rn-dlg *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.rn-dlg .sheet{position:relative;width:100%;max-width:440px;height:auto;min-height:235px;padding:36px 12px 16px;text-align:center;border:1px solid var(--edge);border-radius:30px;background:#ffffffd9;-webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%);box-shadow:0 24px 60px #2b1e3d40;animation:dlgin .22s ease-out}\n@keyframes dlgin{from{transform:scale(.92);opacity:0}to{transform:scale(1);opacity:1}}\n.rn-dlg .grab{display:none}\n.rn-dlg .x{position:absolute;top:8px;left:8px;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#6a21e014;color:var(--v);display:flex;align-items:center;justify-content:center;cursor:pointer}\n.rn-dlg .x svg{display:block;width:16px;height:16px}\n.rn-dlg .hint{font:600 13px var(--ui);color:#8a8199}\n.rn-dlg .pw{margin:0 0 6px;min-height:0;line-height:1.5;font:400 clamp(42px,11vw,58px) var(--khatt);color:#d6d0e0}\n.rn-dlg .pw.full{color:#111}\n.rn-dlg .pw.pop{display:block}\n.rn-dlg .pop{animation:pop .5s ease}\n.rn-dlg .tile,.rn-dlg .x{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;outline:none}\n\n.rn-dlg .tile{--c:#6a21e0;--fill:#fff}\n.rn-dlg .tile path{stroke:#6a21e066;stroke-width:1px}\n.rn-dlg .tile.on{--fill:var(--c)}\n.rn-dlg .tile.nxt svg{filter:drop-shadow(0 0 7px #8b4ff0)}\n.rn-dlg .tile.bad{--fill:#ffe3e5}\n.rn-dlg .tile.bad path{stroke:#e5484d}\n.rn-dlg .tiles.joined .tile{--fill:#e6f8ef}\n.rn-dlg .tiles.joined .tile path{stroke:#22b573}\n\n"; document.head.appendChild(s); }
function mountEl(el){
  if(el.getAttribute('data-rn-ar')) return;
  const dataEl=el.querySelector('script.rn-data'); let data=null;
  try{ data=undent(JSON.parse(dataEl.textContent)); }catch(e){ dbg('lesson data: '+e); el.setAttribute('data-rn-ar','1'); injectCss(); el.innerHTML='<p style="text-align:center;padding:24px;color:#e5484d">'+T.bad+'</p>'; return; }
  if(data.subject&&data.subject!=='arabic') return;
  el.setAttribute('data-rn-ar','1'); injectCss();
  if(data.schema!==1){ dbg('unsupported schema '+data.schema); return; }
  try{ mountLesson(el,data); fixText(el); }catch(e){ dbg('mount: '+e); }
}
function scan(root){ Array.prototype.forEach.call((root||document).querySelectorAll('.rn-lesson'),function(el){ mountEl(el); }); }
function cleanup(node){ if(node.nodeType!==1) return; const l=node.matches&&node.matches('.rn-lesson')?[node]:Array.prototype.slice.call(node.querySelectorAll?node.querySelectorAll('.rn-lesson'):[]); l.forEach(function(el){ if(el.__rnStop) el.__rnStop(); }); }
function debugBox(){
  if(!/[?&]debug=1/.test(location.search)) return;
  const b=document.createElement('pre'); b.style.cssText='position:fixed;bottom:0;left:0;right:0;max-height:35vh;overflow:auto;margin:0;padding:8px;background:#1f1a2e;color:#ffd0d3;font:11px/1.4 monospace;z-index:2147483647;direction:ltr;text-align:left'; document.body.appendChild(b);
  window.__rnDbg=function(){ b.textContent+=Array.prototype.join.call(arguments,' ')+'\n'; };
  window.addEventListener('error',function(e){ window.__rnDbg('ERR '+e.message); });
}
function boot(){ debugBox(); scan(document); new MutationObserver(function(ms){ ms.forEach(function(m){ Array.prototype.forEach.call(m.addedNodes,function(n){ if(n.nodeType===1){ if(n.matches('.rn-lesson')) mountEl(n); else scan(n); } }); Array.prototype.forEach.call(m.removedNodes,cleanup); }); }).observe(document.documentElement,{childList:true,subtree:true}); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
window.RN_ARABIC={version:'arabic-0.2.0-dev',mount:mountEl}; if(!window.RN) window.RN=window.RN_ARABIC;

})();
