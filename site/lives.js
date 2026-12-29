/* Pages about people, and about subjects that aren't a place, such as electricity. The view follows the article: it moves to where each part happened,
   or to an idea at its own place and size (ideas.js). A page file turns this on with these scene settings. on and size are the view it opens with.
     life, born, died and photo are for people, and the rest works on any page. Without born there is no line of years, and stops can be {}:
     a section that isn't in it stays where the page is, as wide as its idea asks for (wide, in metres) or as the page
     open    an idea to show in the view it opens with
     life    [[place, latitude, longitude, year], ...] where they lived, in order. Drawn as a path over the globe
     born, died  years, with decimals for months
     stops   {section title: {at, wide, years, when, place, aged}, ...}, one for every section. Only people need years
               at      [latitude, longitude], "sun", "night" (wherever on Earth it is about midnight now), {"sky": [right ascension in hours, declination, light-years]},
                       or {"page": "cygnus-x-1"} for the place of a page out in space
               wide    how much to show, in metres
               years   [from, to], for the line of years. when is the same in words, if "1902 to 1909" won't do
               place   shown with the years. If it is one of the places in life, that one is picked out
               aged    their age, in words
               layers  ["night", "clouds", "aurora"], any of these to show on the globe. "night" has the first two without asking
               elev    how high the view looks down from, in radians: 0 is level with the ground, 1.57 straight down. In the scene settings it is for the opening view
               lift    how far above the ground to look, as a share of wide
               spin    1 turns the globe slowly, so that places on every side come past
     pins    {section title: [[name, latitude, longitude, page], ...], ...} other places in a section. With a page's file name at the end, pressing it opens that page
     photo   [file in img/people, what it shows, who by, licence, address], and photos {section title: the same}
     see     [page, ...] other pages worth reading
   A page with a model of its own, such as DNA or the tree of life, opens with that model instead of an idea. It makes way for the scenes, and comes back at the top. */
const LIVES={e:null,k:'',now:'',due:0,t:0,dt:0,
  stop(e,k=this.k){const s=k&&e.sections.find(q=>q.name===k);if(!s)return null;const F=e.first||e,I=IDEAS[s.show];return{at:F.on&&F.on.slice(1),wide:I&&I.wide||F.size*(F.view||1),/* no place of its own */home:!(e.stops[k]||{}).at,...e.stops[k]}},
  /* A subject that has no place, such as light or time, is shown right where the reader was. It has a small scene of its own to open with, or a model that hides the ground.
     Its sections still go to the places they are about */
  free(e){const I=IDEAS[e.open],F=this.first(e);return!e.born&&(F.model?!!e.deep&&!F.exhibit:!!I&&I.solo===1)},
  /* the page is about to open from another one: remember the spot. Opened first of all, it stays at the place in its page file */
  settle(e,h){if(!this.free(e))return;settle(h);e.first.spot=ANCH||HOME_SPOT()},
  GUEST:['guest','host'],
  guest(e,I){const{h,f,body}=e.first.spot,by=beside(h),m=D[e.model]?.base;e.guest=1;e.host=h;e.body=body;e.n=f.n;e.q=f.q;e.b=f.b.clone();e.o=by.applyQuaternion(f.q);if(m)e.o.addScaledVector(f.n,-m*e.size);
    if(/^(body|exo|star)$/.test(body.model)){const u=f.n.clone().applyQuaternion(body.q.clone().invert());e.on=[body.id,Math.asin(cl(u.y,-1,1))/rad,Math.atan2(-u.z,u.x)/rad]}else delete e.on;
    if(I&&I.solo){e.solo=I.solo;e.elev=I.elev||.2}},
  /* a page is about to open: start from its first view, wherever it was left */
  home(e){if(cur===e)cur={...e};if(fl){if(fl.to===e)fl.to=cur;if(fl.from===e)fl.from=cur}if(this.e&&this.e!==e&&this.e.first&&this.e.first.model&&this.now)this.put(this.e,null);this.e=e;this.k=this.now='';this.due=0;this.put(e,null);this.years()},
  OWN:['micro','view','lift','exhibit','tip'],
  /* how the page was before any section moved it */
  first(e){if(!e.first){e.first={on:e.on,size:e.size,parent:e.parent,elev:e.elev};if(e.model!=='none'){e.first.model=e.model;for(const k of this.OWN)e.first[k]=e[k]}}return e.first},
  /* the page has been left: its own model goes back where it was, for the pages around it */
  tidy(){const e=this.e;if(e&&e.first&&e.first.model&&cur&&cur.id!==e.id&&!fl&&this.now){this.k=this.now='';this.put(e,null)}},
  /* move the page itself to one of its places */
  put(e,S,idea=S?null:e.open){const F=this.first(e),old=e.idea&&IDEAS[e.idea];if(old&&old.end&&e.idea!==idea)old.end(e);for(const k of['on','sunpos','sky','body','n','elev','solo','idea',...this.GUEST])delete e[k];e.parent=F.parent;e.size=S?S.wide:F.size;const I=idea&&IDEAS[idea];if(I)e.idea=idea;
    /* a page with a model of its own, such as DNA in its place inside the cell: the model makes way for the scenes, and comes back at the top or where a scene is built on it */
    const own=F.model&&(!S&&!I||I&&I.model);for(const k of this.OWN)e[k]=own?F[k]:undefined;e.model=own?F.model:'none';e.view=own?F.view:1;if(own)e.size=F.size;if(F.exhibit&&!(S&&S.at))e.exhibit=F.exhibit;
    if(!S||own)e.on=F.on;else if(!S.at)e.on=undefined;else if(S.at==='night'){const[lo,la]=HOME.subsolar(Date.now());e.on=['earth',-la,((lo%360+720)%360)-180]}else if(S.at==='sun'){e.sunpos=1;e.parent='sun'}else if(S.at.sky){e.sky=S.at.sky;e.parent='universe'}else if(S.at.page){e.sky=Object.assign([0,0,1],{spot:BY[S.at.page].b.clone(),far:BY[S.at.page].size>1e20/* a whole galaxy: keep the view that shows its arms */});e.parent=BY[S.at.page].parent}else e.on=['earth',...S.at];
    if(I&&I.solo&&!e.exhibit){e.solo=I.solo;e.elev=I.elev||.2}else if(own)e.elev=F.elev;else if(S&&e.on)e.elev=S.wide>4e6?1.45:1.2;const up=S?S.elev:F.elev;if(up)e.elev=up;if(S&&S.lift)e.lift=S.lift;
    locate(e);if(F.spot&&(!S||S.home)&&!e.exhibit){const v=e.elev;this.guest(e,I);if(up)e.elev=v}
    if(e.exhibit){anchor();if(I)e.min=e.L-.6}if(e.solo)e.b.addScaledVector(e.n,I.solo>1?I.high||e.size*100:.85);if(e.solo||!e.on)e.min=e.L-.6},
  /* the reader has reached another section (s), or gone back above the first */
  go(s){if(cur!==this.e||!cur)return;const k=s?s.name:'';if(this.k===k)return;this.k=k;this.years();/* wait a moment, so that scrolling past several sections makes one flight */this.due=calm?1:240},
  /* the ordinary layers of Earth that this part asks for: these pages leave them off, so that places can be seen */
  layer(k){const S=this.stop(cur,this.now);return S&&(S.layers?S.layers.includes(k):S.at==='night'&&k!=='aurora')?1:0},
  step(dt){this.tidy();if(cur!==this.e||!cur){this.due=0;if(!fl||!fl.from.stops)return}
    if(this.due>0&&(this.due-=dt)<=0)this.move();
    const e=cur,S=e.stops&&this.stop(e,this.now);if(calm)PARTS.step(dt,0);if(calm||document.hidden)return;
    if(e.idea||fl&&fl.from.idea){if(!fl||fl.e>.6)this.t=PARTS.step(dt,this.t);this.dt=dt/1000;dirty=true}
    if(S&&S.spin&&!fl&&!drag&&!roam&&!ZT){e.on=['earth',e.on[1],((e.on[2]-dt*.0075+540)%360)-180];const f=surface(BY.earth,e.on[1],e.on[2]);e.n=f.n;e.b=f.b;e.q=f.q;e.up=null;dirty=true}},
  move(){const e=cur,k=this.k;if(k===this.now)return;const s=e.sections.find(q=>q.name===k),was={...e};if(fl){if(fl.to===e)fl.to=was;if(fl.from===e)fl.from=was}cur=was;was.ran=this.t;was.key=this.now;const q=cam.quaternion.clone(),bg=state().bg;this.now=k;this.t=0;this.put(e,this.stop(e,k),s&&s.show);fly(e);
    /* carry on from the way the view is turned at this moment, even halfway through a flight */
    if(fl){yaw=tilt=sway=0;fl.bg=bg;carry(q)}
    dirty=true},

  /* stopped by hand on the way, nearer to where it set off (was): the page goes back there */
  back(was){const e=this.e;for(const k of['on','sunpos','sky','body','n','elev','lift','solo','idea',...this.GUEST])delete e[k];const{key,ran,...at}=was;Object.assign(e,at);this.k=this.now=key;this.t=ran;this.years()},

  /* ---------- drawing ---------- */
  draw(rel,relB,s,scr,pin,lab,faces){const P=cur.stops?cur:fl&&fl.from.stops?fl.from:null;if(!P)return;const dt=this.dt;this.dt=0;
    for(const[e,a]of fl?[[fl.from,1-ss(fl.e,0,.3)],[cur,ss(fl.e,.6,.96)]]:[[cur,1]]){if(!e.stops||a<.01)continue;const I=e.idea&&IDEAS[e.idea],p=rel(e),d=e.size*s;
      if(I&&I.draw&&d<30&&d>.004&&p.length()<30){let q=e.q;if(e.sky){const u=e.b.clone().normalize().negate();q=look(u,Math.abs(u.y)>.95?v3(1,0,0):UP).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1,0,0),.5))}I.draw({e,p,d,q,a,scr,lab,relB,dt:e===cur?dt:0,t:calm?PARTS.still(I):e===cur?this.t:e.ran||0,at:(x,y,z)=>v3(x,y,z).multiplyScalar(d).applyQuaternion(q).add(p)})}}
    this.path(P,relB,s,scr,pin,lab,faces)},
  /* the places they lived, joined in order. What is still to come is faint */
  path(P,relB,s,scr,pin,lab,faces){const fade=ss(L,4.4,5)*(1-ss(L,7.7,8.1));if(fade<.02||!P.life&&!P.pins)return;const E=BY.earth,R=E.size/2,C=relB(E.b),S=this.stop(P,this.now),until=S&&S.years?S.years[1]:1e9,title=this.now,pins=P.pins&&P.pins[title],X=cam.position.clone().sub(C),n=q=>onBall(q[1],q[2]).applyQuaternion(E.q),on=v=>C.clone().addScaledVector(v,R*s);
    /* behind the globe? */const hid=p=>{const v=p.clone().sub(cam.position),l=v.length(),c=C.clone().sub(cam.position);v.divideScalar(l);const t=c.dot(v),r=R*s;return t<l&&c.lengthSq()-t*t<r*r*.995&&l>Math.sqrt(Math.max(0,X.lengthSq()-r*r))*.98};
    const arc=(A,B,c,w,a,dash)=>{const g0=A.angleTo(B),m=Math.max(6,Math.ceil(g0*40)),q=new THREE.Quaternion().setFromUnitVectors(A,B);if(g0<1e-4)return;g.save();g.globalAlpha=a*fade;g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';if(dash)g.setLineDash(dash);g.beginPath();let up=0;for(let i=0;i<=m;i++){const t=i/m,p=C.clone().addScaledVector(A.clone().applyQuaternion(ONEQ.clone().slerp(q,t)),R*s*(1+.16*g0*4*t*(1-t)));if(hid(p)){up=0;continue}const z=scr(p);if(!z.ok){up=0;continue}up?g.lineTo(z.x,z.y):g.moveTo(z.x,z.y);up=1}g.stroke();g.restore()},ONEQ=new THREE.Quaternion();
    const O=P.life||[];if(!pins&&!P.idea)for(let i=1;i<O.length;i++){const past=O[i][3]<=until+.99;arc(n(O[i-1]),n(O[i]),past?'#ffd84a':'#fff',past?2.2:1.4,past?.95:.35,past?null:[2,6])}
    if(pins&&!P.idea&&O.length){const H=O.filter(q=>q[3]<=until).pop();for(const q of pins)arc(n(H),n(q),'#ffd84a',1.6,.75)}
    if(fade<.5)return;const seen=new Set();
    if(pins)for(const q of pins){const v=n(q),p=on(v);if(faces(p,v)&&pin(p,4.5,'#ffd84a'))lab(q[0],p,17,9e4,BY[q[3]]||0,'#ffe48a')}
    else for(let i=0;i<O.length;i++){const q=O[i];if(seen.has(q[0]))continue;seen.add(q[0]);const v=n(q),p=on(v),here=S&&S.place===q[0],past=q[3]<=until+.99;if(!faces(p,v)||!pin(p,here?6:4,past?'#ffd84a':'#c9d0dc',here))continue;const k=P.sections.find(x=>(P.stops[x.name]||{}).place===q[0]);
      lab(S?q[0]:`${q[0]}, ${q[3]}`,p,here?21:16,here?1e6:(past?9e4:4e4)+i,k?{jump:()=>this.show(k.name)}:0,here?'#ffd84a':past?'#ffe48a':'#fff')}},
  /* names already on the path, so the map doesn't write them twice */
  named(t){return!!(cur.life&&cur.life.some(q=>q[0]===t))},
  /* a place on the path was pressed: open the part of the article about it */
  show(name){const shut=!document.body.classList.contains('reading');if(shut)$('read').click();setTimeout(()=>{const P=$('panel'),q=[...$('parts').children].find(s=>s.querySelector('h2').textContent===name);if(!q)return;
    /* stop just where this section becomes the one being read, so that a short one isn't passed over */
    const y=q.getBoundingClientRect().top-P.getBoundingClientRect().top+P.scrollTop,h=P.clientHeight;let t=y;for(let i=0;i<30;i++)t=y-this.line(P,t)*h+24;P.scrollTo({top:Math.max(5,t),behavior:calm?'auto':'smooth'})},shut&&!calm?380/* once the article has slid open */:0)},
  /* the line a section has to cross to be the one being read, as a share of the panel's height. It stays put until the last screenful, because these pages are long */
  line(P,at=P.scrollTop){const h=P.clientHeight;return .4+.6*cl((at-(P.scrollHeight-h*2))/h)},

  /* ---------- the article ---------- */
  when(S){if(S.when||!S.years)return S.when||'';const[a,b]=S.years.map(Math.floor);return a===b?String(a):`${a} to ${b}`},
  picture(q){const[f,t,by,li,u]=q;return`<figure class="shot"><button type="button" data-pic="${esc(f)}" aria-label="Enlarge the picture"><img src="img/people/${esc(f)}" alt="${esc(t)}" loading="lazy"></button><figcaption>${esc(t)}. <a href="${esc(u)}" target="_blank" rel="noopener">${esc(by)}</a>, ${esc(li.toLowerCase())}</figcaption></figure>`},
  /* what goes above and below a section's words */
  above(e,s){const S=e.stops&&e.stops[s.name];const w=S&&(e.born===undefined?[this.when(S),S.place].filter(Boolean).join(', '):this.when(S));return w?`<p class="when">${esc(w)}</p>`:''},
  below(e,s){const I=IDEAS[s.show];return(e.photos&&e.photos[s.name]?this.picture(e.photos[s.name]):'')+(I&&I.note?`<p class="q">${esc(I.note)}</p>`:'')+(I&&I.more?I.more(e):'')},
  /* the strip that stays at the top while reading: the year, the place, and how far through the life this is */
  years(e=this.e){const q=$('years');document.body.classList.toggle('staged',!!e);q.hidden=!e||e.born===undefined;if(q.hidden)return;const S=this.stop(e)||{years:[e.born,e.died],place:'A life of '+Math.floor(e.died-e.born)+' years'},a=e.born,b=e.died,end=Math.max(b,...Object.values(e.stops).map(s=>s.years[1])),x=y=>y<=b?(y-a)/(b-a)*(end>b?86:100):86+(y-b)/(end-b)*14;
    q.innerHTML=`<b>${esc(this.when(S))}</b><span>${esc([S.place,S.aged&&'aged '+S.aged].filter(Boolean).join(', '))}</span><i class="line" style="--b:${x(b)}%"><i style="left:${x(S.years[0])}%;width:${x(S.years[1])-x(S.years[0])}%"></i></i>`}};
