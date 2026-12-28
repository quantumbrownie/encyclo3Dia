/* The layout around the 3D view: where it sits, the name with its line, "Read more" and the layers menu.
   Loads before the engine and works from the page itself: app.js fills the panel, and this arranges it. The styles are in look.css. */
const LOOK=(()=>{
  const el=id=>document.getElementById(id),wide=()=>innerWidth>=820,panel=el('panel'),menu=el('menu'),opener=el('mapbtn'),more=el('read');
  let reading=false,view=null;
  const own={refit:()=>{}}; // engine.js puts size() here

  /* ---------- the space left for the 3D view: left edge, top, bottom ---------- */
  own.free=(W,H)=>{
    fit();const p=panel.getBoundingClientRect();
    const tall=reading||p.height>H*.55;document.body.classList.toggle('tall',tall); // a long article gets a side of its own, and a darker ground
    if(wide())return[tall?Math.min(560,W*.45):Math.round(W*.2),66,H-84];
    const low=menu.hidden?p.top:Math.min(p.top,menu.getBoundingClientRect().top+48);
    return[0,el('top').getBoundingClientRect().bottom+4,low-58];
  };
  own.zoom=()=>reading?1:1.08; // how much larger things are drawn than the frame they are measured by
  own.place=v=>{ // called with the view's {W,H,cx,cy,V} each time it changes
    view=v;const y=wide()?14:v.H-panel.getBoundingClientRect().top+8;
    el('tools').style.bottom=el('nav').style.bottom=y+'px';beside();line();
  };
  const beside=()=>{el('nav').style.right=wide()?el('tools').offsetWidth+34+'px':''};
  new ResizeObserver(beside).observe(el('tools'));

  /* ---------- the name: as large as fits on two lines, or three for long ones ---------- */
  function fit(){
    const h=el('name');let s=wide()?Math.min(84,innerWidth*.06):40;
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
    more.textContent=on?'Show less':'Read more'+(parts.length?': '+new Intl.ListFormat('en-AU').format(parts):'');more.setAttribute('aria-expanded',on);
    if(!on){panel.scrollTop=0;el('cred').open=false;panel.dispatchEvent(new Event('scroll'))/* so an open section closes */}own.refit();
  }
  more.onclick=()=>read(!reading);
  el('cred').addEventListener('toggle',()=>{if(el('cred').open&&!reading)read(true)});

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
    opener.hidden=!all.length;opener.innerHTML=`${earth?'Map layers':'Show'}<span>${n} on</span>`;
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

  /* a new page starts short, at its top */
  let last='';new MutationObserver(()=>{const n=el('name').textContent;if(n===last)return;last=n;if(!wide())open(false);read(false)}).observe(el('name'),{childList:true});
  document.fonts?.ready.then(()=>own.refit());
  read(false);
  return own;
})();
