/* The layout around the 3D view: where it sits, the name with its line, scrolling up the full article and the layers menu.
   Loads before the engine and works from the page itself: app.js fills the panel, and this arranges it. The styles are in look.css. */
const LOOK=(()=>{
  const el=id=>document.getElementById(id),wide=()=>innerWidth>=820,panel=el('panel'),menu=el('menu'),opener=el('mapbtn'),more=el('read');
  let reading=false,view=null;
  const own={refit:()=>{}}; // engine.js puts size() here

  /* ---------- the space left for the 3D view: left edge, top, bottom ---------- */
  let ease=null; // while an article opens or closes: where the view was, and how far it has got
  const mix=(a,b)=>ease?ease.from[a]+(b-ease.from[a])*ease.k:b;
  own.free=(W,H)=>[...space(W,H).entries()].map(([i,v])=>mix(i,v));
  const space=(W,H)=>{
    fit();const top=panel.offsetTop; // not its box on screen, which is still moving while an article opens
    const tall=reading||panel.offsetHeight>H*.55;document.body.classList.toggle('tall',tall); // a long article gets a side of its own, and a darker ground
    if(wide())return[tall?Math.min(560,W*.45):Math.round(W*.2),66,H-84];
    /* on a phone, the buttons lie over the foot of the view, and the view stops short of them only a little */
    const low=menu.hidden?top-28:Math.min(top-28,menu.getBoundingClientRect().top-10);
    return[0,el('form').getBoundingClientRect().bottom,low];
  };
  own.zoom=()=>mix(3,reading?1:wide()?1.08:1.14); // how much larger things are drawn than the frame they are measured by
  own.place=v=>{ // called with the view's {W,H,cx,cy,V} each time it changes
    view=v;const up=v.H-panel.offsetTop,y=wide()?14:up;document.body.style.setProperty('--up',up+'px');
    el('tools').style.bottom=el('nav').style.bottom=y+'px';beside();line();
  };
  /* the layers button stands left of the other buttons, or above them on a phone, where it rides on the menu while that is open so that it can close it */
  const beside=()=>{
    const nav=el('nav'),right=el('tools').offsetWidth+34,foot=parseFloat(el('tools').style.bottom)||0;nav.style.right=wide()?right+'px':'';
    opener.style.right=wide()?right+(nav.offsetWidth&&nav.offsetWidth+8)+'px':'';opener.style.bottom=(wide()?foot:menu.hidden?foot+nav.offsetHeight:menu.offsetHeight+4)+'px';
  };
  {const o=new ResizeObserver(beside);['tools','nav','menu'].forEach(i=>o.observe(el(i)))}

  /* ---------- the name: as large as fits on two lines, or three for long ones ---------- */
  function fit(){
    const h=el('name');let s=wide()?Math.min(84,innerWidth*.06):32;
    const set=()=>h.style.setProperty('font-size',s+'px','important');
    h.style.overflowWrap='normal';set();
    while(s>24&&(h.scrollWidth>h.clientWidth||h.offsetHeight>s*(s>56?2.2:3.2))){s-=3;set()}
    s-=1;set();h.style.overflowWrap='';
  }

  /* ---------- the line from the name to the thing, while it is where the page first shows it ---------- */
  function line(){
    const s=el('lead'),hide=()=>s.setAttribute('hidden','');
    if(!view||!wide()||reading||!el('front').hidden)return hide();
    const{W,H,cx,cy,V}=view,r=document.createRange();r.selectNodeContents(el('name'));
    const b=[...r.getClientRects()].pop();if(!b)return hide();
    const x=b.right+18,y=b.top+b.height*.56,a=Math.atan2(y-cy,x-cx),ex=cx+V*.335*Math.cos(a),ey=cy+V*.335*Math.sin(a);
    if(ex<x+40||y<ey)return hide();
    const bend=Math.max(x+20,Math.min(ex-30,ex-(y-ey)*.6));
    s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.firstElementChild.setAttribute('d',`M${x} ${y}H${bend}L${ex} ${ey}`);
    s.lastElementChild.setAttribute('cx',ex);s.lastElementChild.setAttribute('cy',ey);s.removeAttribute('hidden');
  }
  new MutationObserver(line).observe(el('front'),{attributes:true,attributeFilter:['hidden']});

  /* ---------- short or full article ---------- */
  function read(on){
    reading=on;document.body.classList.toggle('reading',on);
    const parts=[...document.querySelectorAll('#parts h2')].map(h=>h.textContent.toLowerCase());
    more.textContent=on?'Show less':'Scroll for more'+(wide()&&parts.length&&el('years').hidden/* a life has too many parts to list */?': '+new Intl.ListFormat('en-AU').format(parts.length>6?[...parts.slice(0,3),`${parts.length-3} more`]:parts):'');more.setAttribute('aria-expanded',on);
    if(!on){panel.scrollTop=0;el('cred').open=false;panel.dispatchEvent(new Event('scroll'))/* so an open section closes */}own.refit();
  }
  /* the same, with the name carried from its old place to its new one and the view moving over to make room */
  function slide(on){
    if(on===reading)return;
    const y=()=>el('name').getBoundingClientRect().top,W=innerWidth,H=innerHeight,still=panel.scrollTop>0||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const seen=()=>{if(on&&reading)panel.dispatchEvent(new Event('scroll'))}; // so a chart already in sight is drawn
    slid=performance.now();if(still){read(on);return seen()}
    const was=y(),from=[...own.free(W,H),own.zoom()],mine=ease={from,k:0};
    panel.getAnimations().forEach(a=>a.cancel());read(on);
    panel.animate([{transform:`translateY(${was-y()}px)`},{transform:'none'}],{duration:SLIDE,easing:'cubic-bezier(.2,.7,.3,1)'});
    const t0=performance.now(),step=()=>{if(ease!==mine)return;const t=Math.min(1,(performance.now()-t0)/SLIDE);if(t<1){mine.k=1-(1-t)**3;requestAnimationFrame(step)}else{ease=null;seen()}own.refit()};
    requestAnimationFrame(step);
  }
  more.onclick=()=>slide(!reading);

  /* scrolling down on a short article brings up the rest. Scrolling up again from its top puts it away,
     but only as a new movement, so running back up to the top doesn't close it by accident */
  const SLIDE=320;let slid=-1e9,wheel={t:-1e9,sum:0,top:true},touch=null;
  panel.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const now=performance.now();if(now-wheel.t>200||e.deltaY*wheel.sum<0)wheel={sum:0,top:panel.scrollTop<1};wheel.t=now;
    if(now-slid<SLIDE){wheel.sum=0;return e.preventDefault()} // the movement that opened it shouldn't also run past the start
    wheel.sum+=e.deltaY*(e.deltaMode?18:1);
    if(!reading&&wheel.sum>12){e.preventDefault();slide(true)}
    else if(reading&&wheel.top&&panel.scrollTop<1&&wheel.sum<-40)slide(false);
  },{passive:false});
  panel.addEventListener('touchstart',e=>{const t=e.touches[0];touch=e.touches.length>1||e.target.matches('input')?null:{x:t.clientX,y:t.clientY,top:panel.scrollTop<1}},{passive:true});
  panel.addEventListener('touchmove',e=>{
    if(!touch)return;const t=e.touches[0],up=touch.y-t.clientY;
    if(e.touches.length>1||Math.abs(t.clientX-touch.x)>Math.max(12,Math.abs(up))){touch=null;return}
    if(!reading&&up>14){touch=null;slide(true)}
    else if(reading&&up<-40){const top=touch.top&&panel.scrollTop<1;touch=null;if(top)slide(false)}
  },{passive:true});
  el('cred').addEventListener('toggle',()=>{if(el('cred').open&&!reading){read(true);el('cred').scrollIntoView()}});

  /* ---------- the layers menu: switches for the buttons app.js puts in #layers ---------- */
  const GROUPS=[['Sky',['clouds','night','aurora']],['Sea and ice',['ice','sst','sea','ocean']],['Wind',['jet','trade','jul','jan']],['Moving ground',['plates','drift','quakes','volc']],['Land',['photo','coast']]];
  const chips=()=>[...el('layers').querySelectorAll('[data-l]')],isOn=b=>b.getAttribute('aria-pressed')==='true';
  function fill(){
    const all=chips(),earth=all.some(b=>b.dataset.l==='volc')&&all.length>9,left=new Map(all.map(b=>[b.dataset.l,b])),focus=menu.contains(document.activeElement)&&document.activeElement.dataset.sw,at=menu.scrollTop;
    const row=k=>{const b=left.get(k);left.delete(k);return b?`<button role="switch" data-sw="${k}" aria-checked="${isOn(b)}"><span>${b.innerHTML}</span><i></i></button>`:''};
    const parts=GROUPS.map(([n,ks])=>[n,ks.map(row).join('')]).filter(p=>p[1]),rest=[...left.keys()].map(row).join('');
    if(rest)parts.push([parts.length?'Other':'',rest]);
    const n=all.filter(isOn).length;
    menu.innerHTML=parts.map(([t,h])=>`<section>${t?`<h3>${t}</h3>`:''}${h}</section>`).join('')+(earth?`<button id="clear"${n?'':' disabled'}>Turn all off</button><p></p>`:'');
    if(earth)menu.lastElementChild.textContent=el('hn').textContent;
    el('hn').classList.toggle('moved',earth);
    opener.hidden=!all.length;const word=earth?'Map layers':'Show';opener.innerHTML=`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 4.8-9 4.8-9-4.8zM3.5 13.2L12 17.7l8.5-4.5"/></svg><b>${word}</b><span>${n}<i> on</i></span>`;opener.setAttribute('aria-label',`${word}, ${n} on`);
    if(!all.length)menu.hidden=true;
    menu.scrollTop=at;if(focus)menu.querySelector(`[data-sw="${focus}"]`)?.focus();
  }
  const open=on=>{if(menu.hidden===!on)return;menu.hidden=!on;opener.setAttribute('aria-expanded',on);if(!wide())own.refit()};
  opener.onclick=()=>open(menu.hidden);
  menu.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='clear'){chips().filter(isOn).forEach(c=>c.click());fill();menu.querySelector('[data-sw]').focus()}
    else chips().find(c=>c.dataset.l===b.dataset.sw)?.click();
  };
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);opener.focus()}});
  el('c').addEventListener('pointerdown',()=>{if(!wide())open(false)});
  el('q').addEventListener('focus',()=>open(false));
  new MutationObserver(fill).observe(el('layers'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  new MutationObserver(fill).observe(el('hn'),{childList:true});

  /* ---------- search on a phone: an icon until it is wanted, then the whole top row ---------- */
  const find=el('find'),seek=on=>{if(document.body.classList.contains('seeking')===on)return;document.body.classList.toggle('seeking',on);find.setAttribute('aria-label',on?'Close search':'Search')};
  const leave=()=>{seek(false);el('q').blur();el('list').hidden=true;el('q').setAttribute('aria-expanded','false')};
  find.onclick=()=>document.body.classList.contains('seeking')?leave():el('q').focus();
  el('q').addEventListener('focus',()=>seek(true));
  el('c').addEventListener('pointerdown',()=>{if(!wide())leave()});
  new MutationObserver(()=>{if(el('list').hidden)seek(false)}).observe(el('list'),{attributes:true,attributeFilter:['hidden']});

  /* a new page starts short, at its top */
  let last=el('name').textContent;new MutationObserver(()=>{const n=el('name').textContent;if(n===last)return;last=n;if(!wide())open(false);ease=null;panel.getAnimations().forEach(a=>a.cancel());read(false)}).observe(el('name'),{childList:true});
  document.fonts?.ready.then(()=>own.refit());
  read(false);
  /* until the engine calls place(), the page is laid out as it will be, so that nothing jumps when the view arrives */
  fit();{const up=innerHeight-panel.offsetTop;document.body.style.setProperty('--up',up+'px');el('tools').style.bottom=(wide()?14:up)+'px'}
  return own;
})();
