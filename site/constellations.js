/* The constellations. data/constellations.json: [code, name, English name, [middle: ra hours, dec degrees, half-width in degrees],
   stars as [ra, dec, light-years (0 if not known), magnitude, colour index, name], lines as lists of star numbers].
   An entry with `con` is one of them (its code), or the whole sky ('all').
   Seen from Earth the camera sits exactly at the Sun, so the figure looks as it does in the sky, and zooming changes the lens instead of moving.
   Turning swings the camera out round the middle of the figure, where the stars are at their real distances. */
const FIG={D:null,BY:{},k:null,W0:3e14,
  note:'The lines are one common way to join the stars. The official constellations are areas of sky, with no set lines. The farther a star is, the less certain its distance.',
  on(e){return!!e&&!!e.con},one(e){return!!e&&!!e.con&&e.con!=='all'},
  /* sets the size of the view for an entry: L from Earth, and Ls from the side */
  place(e){const all=e.con==='all';if(all)e.b=SUN.clone();e.far=all?this.W0:e.sky[2]*LY;const half=all?34:Math.min(e.wide*1.18+1,52);e.L=lg(e.far*2*Math.tan(half*rad));e.min=e.L-1.1;e.Ls=all?e.L:lg(e.sky[2]*2*LY*1.3)},
  /* how far the view has swung away from Earth's, 0 to 1 */
  turned(){return ss(Math.acos(cl(Math.cos(yaw)*Math.cos(tilt),-1,1)),.02,1.15)},
  /* camera distance in frame widths. It is the plain one everywhere but here */
  lensAt(e,l,k){if(!this.on(e))return DIST0;const t=Math.max(k,ss(l,e.L+.35,e.L+1.1)),d=cl(e.far/10**l,.32,60);return Math.exp(Math.log(d)*(1-t)+Math.log(DIST0)*t)},
  /* once a frame, before anything is drawn */
  tick(){const f=fl;if(this.one(cur)&&!f){const k=this.turned(),was=this.k||0;const deg=Math.round(CTL.con.get());this.k=k;L+=(k-was)*(cur.Ls-cur.L);if(deg!==this.deg){this.deg=deg;self.dispatchEvent(new Event('ctl'))}}else this.k=this.deg=null;
    if(f&&!f.lens)f.lens=DIST;const t=f?ss(f.e,.15,.95):1,to=this.lensAt(cur,f?cur.L:L,f?0:this.k||0);DIST=f?Math.exp(Math.log(f.lens)*(1-t)+Math.log(to)*t):to;
    const v=2*Math.atan(H/V/(2*DIST))/rad;if(Math.abs(v-cam.fov)>1e-6){cam.fov=v;cam.updateProjectionMatrix()}},
  /* how much of the picture is the sky from Earth */
  sky(){const a=e=>this.on(e)?1:0;return fl?a(fl.from)*(1-ss(fl.e,0,.5))+a(cur)*ss(fl.e,.5,1)-(a(fl.from)&&a(cur)?ss(fl.e,.5,1)-ss(fl.e,0,.5):0):a(cur)*(1-ss(L,cur.L+.5+(this.k||0)*(cur.Ls-cur.L),cur.L+1.2+(this.k||0)*(cur.Ls-cur.L)))},
  /* between two of these pages the camera stays at the Sun and only turns */
  pan(f){return this.on(f.from)&&this.on(f.to)&&f.stay},
  look(e){const d=(e.con==='all'?sky(5.6,6):e.b.clone().sub(SUN)).normalize(),n=sky(0,90),u=n.addScaledVector(d,-n.dot(d)).normalize();return[look(d.clone().negate(),u),e.con==='all'?sky(0,90):u]},
  star(s){return ENT.find(e=>e.model==='star'&&(e.name===s[5]||e.id==='alpha-centauri'&&s[5]==='Rigil Kentaurus'))||find('n-'+slug(s[5]))},
  ready(D){this.D=D.map(([code,name,en,mid,stars,lines])=>{const S=stars.map(([ra,dec,ly,mag,ci,n])=>{const own=n&&ENT.find(e=>e.model==='star'&&e.name===n);return{n,mag,ly:own?own.sky[2]:ly,d:sky(ra,dec),c:heat(tempOf(ci)),own:n?1:0,row:[ra,dec,ly,mag,ci,n]}});
      const known=S.filter(s=>s.ly).sort((a,b)=>a.ly-b.ly),hi=known[known.length-1],F={code,name,en,mid,S,lines,near:known[0],hi,d:S.reduce((v,s)=>v.add(s.d),v3()).normalize()};
      /* a star of unknown distance is drawn level with the middle one, and marked */
      for(const s of S)if(!s.ly){s.ly=known[known.length>>1].ly;s.guess=1}
      let e=ENT.find(e=>e.con===code);if(!e){e=this.entry(F);add2(e)}F.e=e;return this.BY[code]=F});
    if(cur&&cur.con)article(cur);self.dispatchEvent(new Event('ctl'));dirty=true},
  entry(F){const[ra,dec,w]=F.mid,top=[...F.S].sort((a,b)=>a.mag-b.mag)[0],ly=x=>'about '+about(+x.toPrecision(2))+' light-years',up=s=>s[0].toUpperCase()+s.slice(1),en=F.en!==F.name?F.en:'',day=new Date(Date.UTC(2026,2,20)+(ra-9)*15.22*864e5),n=Math.min(90,dec-w+90),s=Math.max(-90,dec+w-90),deg=x=>Math.abs(Math.round(x))+'° '+(x<0?'S':'N');
    return{id:'k-'+slug(F.name),name:F.name,kind:'Constellation'+(en?', the '+en:''),alias:en?[en]:[],parent:'constellations',con:F.code,wide:w,sky:[ra,dec,F.hi.ly/2],size:F.hi.ly*LY,model:'none',ctl:'con',quiet:2,
      text:`${F.name} is one of the 88 constellations that divide up the whole sky. The stars in its figure lie between ${about(+F.near.ly.toPrecision(2))} and ${about(+F.hi.ly.toPrecision(2))} light-years away, so they are neighbours only as seen from Earth.`,
      facts:{...(top.n?{'Brightest star':top.n}:{}),'Nearest star shown':up(ly(F.near.ly)),'Farthest star shown':up(ly(F.hi.ly)),'Highest at 9 pm':'Around '+day.toLocaleDateString('en-AU',{month:'long',timeZone:'UTC'}),'All of it can be seen':`From ${deg(n)} to ${deg(s)}`}}},
  draw(relB,s,scr,lab){const c=this.sky();if(!this.D||c<.01)return;const k=this.k||0,me=this.one(cur)?cur:null,C=cam.position,E=relB(SUN),far=d=>C.clone().addScaledVector(d,300),
      seg=(a,b)=>{const p=scr(a),q=scr(b);if(!p.ok||!q.ok)return;g.moveTo(p.x,p.y);g.lineTo(q.x,q.y)};g.lineCap='round';
    /* every figure, as lines on the sky */
    const bg=c*(1-ss(k,0,.35));if(bg>.01)for(const F of this.D){if(F.e===me)continue;const a=bg*(me?.2:.62),q=scr(far(F.d));g.globalAlpha=a;g.strokeStyle=F.e.written?'#ffe48a':'#9cc6ff';g.lineWidth=1.3;g.beginPath();for(const l of F.lines)for(let i=1;i<l.length;i++)seg(far(F.S[l[i-1]].d),far(F.S[l[i]].d));g.stroke();
      if(!me){g.fillStyle='#fff';g.globalAlpha=bg;for(const t of F.S){if(t.mag>4)continue;const p=scr(far(t.d));if(p.ok){g.beginPath();g.arc(p.x,p.y,cl(3.1-t.mag*.55,.9,3.6),0,T);g.fill()}}}
      if(!fl&&q.ok&&(!me||bg>.6))lab(F.name,far(F.d),0,me?300:3e3+F.mid[2]*20+(F.e.written?5e3:0),F.e,me?'#93a2bd':F.e.written?'#ffe9a8':'#cfe0ff')}
    const F=me&&this.BY[me.con];if(!F){g.globalAlpha=1;return}
    /* the one on show, with each star at its own distance */
    const P=F.S.map(q=>relB(SUN.clone().addScaledVector(q.d,q.ly*LY))),a=fl?ss(fl.e,.6,1):c;
    if(k>.03){g.globalAlpha=a*.3*k;g.strokeStyle='#ffd84a';g.lineWidth=1;g.setLineDash([2,5]);g.beginPath();for(const p of P)seg(E,p);g.stroke();g.setLineDash([])}
    g.globalAlpha=a*.85;g.strokeStyle='#9cc6ff';g.lineWidth=1.8;g.beginPath();for(const l of F.lines)for(let i=1;i<l.length;i++)seg(P[l[i-1]],P[l[i]]);g.stroke();
    F.S.forEach((q,i)=>{const p=scr(P[i]);if(!p.ok)return;const r=cl(4.9-q.mag*.75,1.7,5.6),G=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r*3);G.addColorStop(0,'#fff');G.addColorStop(.26,q.guess?'#fff':q.c);G.addColorStop(.34,q.c+'77');G.addColorStop(1,q.c+'00');g.globalAlpha=a;g.fillStyle=G;g.beginPath();g.arc(p.x,p.y,r*3,0,T);g.fill();
      if(q.guess&&k>.3){g.globalAlpha=a*k;g.strokeStyle='#fff';g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();g.arc(p.x,p.y,r+5,0,T);g.stroke();g.setLineDash([])}
      if(!fl&&q.n)lab(q.n+(k>.5?q.guess?', distance unknown':', '+about(+q.ly.toPrecision(2))+' ly':''),P[i],17,2e5-q.mag*1e4,this.star(q.row),'#ffe48a')});
    g.globalAlpha=1},
  /* swing smoothly to an angle */
  swing(to){const y=yaw,t0=tilt,me=cur,ms=calm?1:1900;let t=0,l=performance.now();yaw=Math.atan2(Math.sin(y),Math.cos(y));const a=yaw,f=n=>{if(cur!==me||fl||drag||this.go!==f)return;t=Math.min(1,t+Math.min(60,n-l)/ms);l=n;const e=t*t*(3-2*t);yaw=a+(to-a)*e;tilt=t0*(1-e);dirty=true;if(t<1)requestAnimationFrame(f)};this.go=f;requestAnimationFrame(f)}};
const add2=e=>{locate(e);BY[e.id]=e;indexEntry(e,28)};
CTL.con={still:false,init(e){this.still=e.con==='all'},range:()=>[0,90,.5],rate:()=>16,get:()=>cl(Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))/rad,0,90),
  set(t){if(Math.abs(t-this.get())>.26){FIG.go=null;yaw=(yaw>.001?1:-1)*t*rad}t=Math.round(this.get());const F=FIG.BY[cur.con];if(!F)return['Seen from Earth','Loading the stars…'];const n=x=>about(+x.toPrecision(2)),s=q=>q.n||'a star with no common name';
    return[t<2?'Seen from Earth':`Swung round ${t}°`,t<2?'From here the stars seem to lie side by side.':`The nearest star shown is ${s(F.near)}, ${n(F.near.ly)} light-years from us. The farthest is ${s(F.hi)}, ${n(F.hi.ly)} light-years away.`]},
  views:e=>e.con==='all'?[['Northern sky',0,1],['Orion',5.6,0],['Southern sky',12.4,-1]]:[['As seen from Earth',0],['From the side',1],['Whole sky','all']],
  view(v){if(cur.con==='all'){/* turn to a right ascension, looking up or down */const d=v[2]>0?85:v[2]<0?-62:6,y=(v[1]-5.6)*15*rad;ZT={L:cur.L};FIG.turnTo(Math.atan2(Math.sin(y),Math.cos(y)),(d-6)*rad);return}if(v[1]==='all'){visit(BY.constellations);return}FIG.swing(v[1]?-Math.PI/2:0);ZT=null}};
FIG.turnTo=function(y,t){const a=yaw,b=tilt,me=cur;let u=0,l=performance.now();const f=n=>{if(cur!==me||fl||drag||this.go!==f)return;u=Math.min(1,u+Math.min(60,n-l)/(calm?1:1300));l=n;const e=u*u*(3-2*u);yaw=a+Math.atan2(Math.sin(y-a),Math.cos(y-a))*e;tilt=b+(t-b)*e;dirty=true;if(u<1)requestAnimationFrame(f)};this.go=f;requestAnimationFrame(f)};
