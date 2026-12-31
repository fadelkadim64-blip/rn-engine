/* RN Islamic lesson engine */
(function(){
'use strict';
function dbg(){ if(window.__rnDbg) window.__rnDbg.apply(null,arguments); }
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
    ready:fetchBuf,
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
const STEP=650, BSM=['\u0628\u0650\u0633\u0652\u0645\u0650','\u0671\u0644\u0644\u064e\u0651\u0647\u0650','\u0671\u0644\u0631\u064e\u0651\u062d\u0652\u0645\u064e\u0670\u0646\u0650','\u0671\u0644\u0631\u064e\u0651\u062d\u0650\u064a\u0645\u0650'];
function arNum(s){ return String(s).replace(/[0-9]/g,function(d){ return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.charAt(+d); }); }
function el(tag,cls,txt){ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
const CSS=`
@font-face{font-family:'Uthman Naskh';src:local('KFGQPC Uthman Taha Naskh'),url('https://cdn.jsdelivr.net/gh/nuqayah/qpc-fonts@master/various-woff2/UthmanTN1%20Ver10.woff2') format('woff2');font-display:swap}
@font-face{font-family:'DigitalKhatt-V2';src:url('https://static-cdn.tarteel.ai/qul/fonts/dk/DigitalKhattV2.otf') format('opentype');font-display:swap}
.ris{max-width:760px;margin:0 auto;direction:rtl;font-family:'Uthman Naskh','Traditional Arabic',serif;color:#2b1e3d;font-size:clamp(22px,6vw,30px);line-height:2;padding:4px 0;border-radius:30px;background:radial-gradient(circle at 90% 6%,rgba(184,150,255,.34),transparent 34%),radial-gradient(circle at 6% 34%,rgba(255,160,205,.28),transparent 32%),radial-gradient(circle at 92% 66%,rgba(120,205,255,.26),transparent 32%),radial-gradient(circle at 12% 94%,rgba(255,208,110,.28),transparent 30%),#faf8ff}
.ris *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.ris-b{width:97%;margin:16px auto;padding:14px 12px;border-radius:28px;background:linear-gradient(145deg,rgba(255,255,255,.72),rgba(255,255,255,.34) 55%,rgba(255,255,255,.6));border:1px solid rgba(255,255,255,.95);box-shadow:inset 0 1px 0 #fff,inset 0 -8px 18px rgba(150,120,220,.08),0 10px 28px rgba(80,50,150,.13);-webkit-backdrop-filter:blur(16px) saturate(170%);backdrop-filter:blur(16px) saturate(170%)}
.ris-h{display:table;margin:0 auto 10px;padding:0 24px;font-size:1.1em;font-weight:700;color:#5618c4;cursor:pointer;border-radius:40px;background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(226,211,255,.6));border:1px solid #fff;box-shadow:inset 0 -3px 8px rgba(106,33,224,.14),0 5px 14px rgba(106,33,224,.18)}
.ris-u{cursor:pointer;border-radius:14px;padding:0 4px;-webkit-box-decoration-break:clone;box-decoration-break:clone;transition:background .25s,box-shadow .25s}
.ris-u.on,.ris-h.on{background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(229,206,252,.65));box-shadow:inset 0 0 0 1px #fff,0 3px 12px rgba(106,33,224,.22)}
.ris-w{transition:color .3s}
.ris-w.lit,.ris-u.done .ris-end,.ris-h.on{color:#d6246e}
.ris-box{text-align:center}
.ris-quran .ris-box{font-family:'DigitalKhatt-V2','Uthman Naskh',serif;line-height:2.3}
.ris-bsm{display:block;font-feature-settings:'basm' 1;color:#b01458}
.ris-bsm .ris-w.lit,.ris-q .ris-w.lit{color:#6a21e0}
.ris-hadith .ris-box{font-size:1.18em;font-weight:700}
.ris-p.ris-end-line{text-align:left;font-size:.68em;margin-top:4px;padding-left:4px}
.ris-p{margin:6px 0;text-align:right}
.ris-img{display:block;max-width:100%;margin:10px auto;border-radius:20px;pointer-events:none}
.ris-verses{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;font-size:.86em;text-align:center}
.ris-verses.one{grid-template-columns:1fr}
.ris-li{display:flex;gap:8px;margin:4px 0}
.ris-tb{width:100%;border-collapse:separate;border-spacing:0;border-radius:22px;border:1px solid rgba(214,36,110,.22);background:rgba(255,255,255,.5);box-shadow:inset 0 1px 0 #fff,0 6px 16px rgba(214,36,110,.1);font-size:.88em}
.ris-tb td,.ris-tb th{padding:6px 10px;vertical-align:top;text-align:right;border-bottom:1px solid rgba(214,36,110,.18)}
.ris-tb td+td,.ris-tb th+th{border-right:1px solid rgba(214,36,110,.18)}
.ris-tb th{font-weight:700;background:linear-gradient(180deg,rgba(255,255,255,.8),rgba(250,200,224,.7))}
.ris-tb th:first-child{border-top-right-radius:21px}
.ris-tb th:last-child{border-top-left-radius:21px}
.ris-tb tr:last-child td{border-bottom:0}
.ris-tb td:first-child{width:36%}
.ris-q{color:#c8102e;margin-top:10px}
.ris-a{color:#111}
.ris-all{display:block;margin:0 auto 12px;padding:2px 26px;font:inherit;font-size:.75em;cursor:pointer;color:#fff;border:1px solid rgba(255,255,255,.7);border-radius:30px;background:linear-gradient(180deg,#9b63f5,#6a21e0);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 6px 16px rgba(106,33,224,.32)}
`;
const T={all:'\u0627\u0633\u062a\u0645\u0639 \u0644\u0644\u0642\u0635\u0629',stop:'\u0625\u064a\u0642\u0627\u0641',word:'\u0627\u0644\u0643\u0644\u0645\u0629',mean:'\u0645\u0639\u0646\u0627\u0647\u0627',bad:'\u062a\u0639\u0630\u0631 \u0639\u0631\u0636 \u0627\u0644\u062f\u0631\u0633'};
function mountLesson(host,data){
  const root=el('div','ris'), lid=data.lessonId, ids=[];
  let timers=[], cur=null, seqBtn=null, run=0;
  function clear(){ timers.forEach(clearTimeout); timers=[]; if(cur){ cur.classList.remove('on','done'); cur.querySelectorAll('.lit').forEach(function(w){ w.classList.remove('lit'); }); cur=null; } }
  function stopSeq(){ run++; if(seqBtn){ seqBtn.textContent=T.all; seqBtn=null; } }
  function play(node){
    clear(); RNA.stop(); cur=node; node.classList.add('on');
    const id=node.getAttribute('data-id'), r=run;
    node.querySelectorAll('.ris-w').forEach(function(w,k){ timers.push(setTimeout(function(){ w.classList.add('lit'); },k*STEP)); });
    timers.push(setTimeout(function(){ node.classList.add('done'); },node.querySelectorAll('.ris-w').length*STEP));
    return RNA.ready(id).then(function(){ if(cur!==node||r!==run) return 0; RNA.play(id); return RNA.durMs(id); });
  }
  function sequence(list,btn){
    stopSeq(); const mine=run; seqBtn=btn; btn.textContent=T.stop; let i=0;
    (function next(){
      if(mine!==run||!host.isConnected) return;
      if(i>=list.length){ stopSeq(); return; }
      const n=list[i++], rc=n.getBoundingClientRect();
      if(rc.top<60||rc.bottom>window.innerHeight-60) window.scrollBy({top:rc.top-window.innerHeight*0.35,behavior:'smooth'});
      play(n).then(function(ms){ if(mine===run) timers.push(setTimeout(next,ms+350)); });
    })();
  }
  (data.activities||[]).forEach(function(b){
    const D=b.data||{}, key=lid+'.'+b.id+'.', units=[];
    let n=0;
    const sec=el('section','ris-b ris-'+b.type);
    function unit(u){
      const s=el('span','ris-u'); s.setAttribute('data-id',key+'u'+(++n)); ids.push(key+'u'+n);
      u.w.forEach(function(w,k){ if(k) s.appendChild(document.createTextNode(' ')); s.appendChild(el('span','ris-w',w)); });
      if(u.a){ s.appendChild(document.createTextNode(' ')); s.appendChild(el('span','ris-end','\u06dd'+arNum(u.a))); }
      s.onclick=function(){ stopSeq(); play(s); }; units.push(s); return s;
    }
    function cell(to,c){ (c||[]).forEach(function(u){ to.appendChild(unit(u)); to.appendChild(document.createTextNode(' ')); }); return to; }
    if(D.title){ const h=el('h2','ris-h',D.title); ids.push(key+'title'); h.setAttribute('data-id',key+'title'); h.onclick=function(){ stopSeq(); clear(); cur=h; h.classList.add('on'); RNA.ready(key+'title').then(function(){ RNA.play(key+'title'); }); }; sec.appendChild(h); }
    const rows=D.rows||[];
    if(b.type==='quran'||b.type==='hadith'){
      if(D.intro) sec.appendChild(cell(el('div','ris-p'),D.intro));
      const box=el('div','ris-box');
      if(D.basmala){ const d=el('div','ris-bsm'); d.appendChild(unit({w:BSM})); box.appendChild(d); }
      rows.forEach(function(r){ cell(box,r[0]); });
      sec.appendChild(box);
      if(D.outro) sec.appendChild(cell(el('div','ris-p ris-end-line'),D.outro));
    }else if(b.type==='poem'){
      const g=el('div','ris-verses'+(rows.some(function(r){ return r.length>1; })?'':' one'));
      rows.forEach(function(r){ r.forEach(function(c){ g.appendChild(cell(el('div'),c)); }); }); sec.appendChild(g);
    }else if(b.type==='table'){
      const t=el('table','ris-tb');
      if(D.head){ const tr=t.insertRow(); tr.appendChild(el('th','',T.word)); tr.appendChild(el('th','',T.mean)); }
      rows.forEach(function(r){ const tr=t.insertRow(); cell(tr.insertCell(),r[0]); cell(tr.insertCell(),r[1]); }); sec.appendChild(t);
    }else if(b.type==='list'){
      rows.forEach(function(r,i){ const d=el('div','ris-li'); if(D.numbered) d.appendChild(el('span','',arNum(i+1)+'.')); d.appendChild(cell(el('div'),r[0])); sec.appendChild(d); });
    }else if(b.type==='qa'){
      rows.forEach(function(r){ sec.appendChild(cell(el('div','ris-q'),r[0])); sec.appendChild(cell(el('div','ris-a'),r[1])); });
    }else{
      rows.forEach(function(r){
        if(r.img){ const im=el('img','ris-img'); im.src=r.img; im.alt=''; im.draggable=false; sec.appendChild(im); }
        else sec.appendChild(cell(el('div','ris-p'),r[0]));
      });
      sec.addEventListener('contextmenu',function(e){ e.preventDefault(); });
    }
    if(b.type==='story'&&units.length){
      const btn=el('button','ris-all',T.all); btn.type='button';
      btn.onclick=function(){ if(seqBtn===btn){ stopSeq(); clear(); RNA.stop(); } else sequence(units,btn); };
      sec.insertBefore(btn,sec.firstChild);
    }
    root.appendChild(sec);
  });
  host.textContent=''; host.appendChild(root); RNA.preload(ids);
  host.__rnStop=function(){ stopSeq(); clear(); RNA.stop(); };
}
function css(){ if(document.getElementById('rn-style-is')) return; const s=el('style'); s.id='rn-style-is'; s.textContent=CSS; document.head.appendChild(s); }
function mountEl(host){
  if(host.getAttribute('data-rn-is')) return;
  const src=host.querySelector('script.rn-data'); let data;
  try{ data=JSON.parse(src.textContent); }catch(e){ dbg('lesson data: '+e); return; }
  if(data.subject!=='islamic') return;
  host.setAttribute('data-rn-is','1'); css();
  try{ mountLesson(host,data); }catch(e){ dbg('mount: '+e); host.textContent=T.bad; }
}
function scan(r){ r.querySelectorAll('.rn-lesson').forEach(mountEl); }
function boot(){
  if(/[?&]debug=1/.test(location.search)) window.__rnDbg=function(){ console.log.apply(console,arguments); };
  scan(document);
  new MutationObserver(function(ms){ ms.forEach(function(m){
    m.addedNodes.forEach(function(n){ if(n.nodeType===1){ if(n.matches('.rn-lesson')) mountEl(n); else scan(n); } });
    m.removedNodes.forEach(function(n){ if(n.nodeType!==1) return; (n.matches('.rn-lesson')?[n]:Array.from(n.querySelectorAll('.rn-lesson'))).forEach(function(l){ if(l.__rnStop) l.__rnStop(); }); });
  }); }).observe(document.documentElement,{childList:true,subtree:true});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
window.RN_ISLAMIC={version:'islamic-0.2.0-dev',mount:mountEl};
})();
