/* The stars around Sagittarius A*. data/sstars.json: [name, half the orbit's length (arcseconds), eccentricity, inclination, node, pericentre angle (degrees, node from north through east), time of closest approach (year), period (years), e = hot and young or l = cooler and older, brightness in infrared].
   Every orbit is a fixed ellipse, seen at the distance and mass below. */
const NOW=2000+(Date.now()/864e5-10957)/365.25;
const SS={R0:8277,M:4.297e6,t:NOW,D:null,
  on(e){return!!e&&(e.ss||e.id==='sagittarius-a'||e.idea==='sorbits')},
  load(){if(this.ask)return;this.ask=1;fetch('data/sstars.json').then(r=>r.json()).then(d=>{const B=BY['sagittarius-a'],o=B.b.clone().normalize().negate(),N=perpAt(B,o,0),E=perpAt(B,o,90),Z=o.clone().negate(),mix=(n,e,z)=>N.clone().multiplyScalar(n).addScaledVector(E,e).addScaledVector(Z,z);
      this.D=d.map(([name,a,e,i,O,w,tp,P,sp,m])=>{i*=rad;O*=rad;w*=rad;const c=Math.cos,s=Math.sin;return{name,a:a*this.R0,e,tp,P,m,c:name==='S301'?'#ffe07a':sp==='l'?'#ffa66b':sp==='e'?'#9cc6ff':'#e4e8f2',p:mix(c(w)*c(O)-s(w)*s(O)*c(i),c(w)*s(O)+s(w)*c(O)*c(i),s(w)*s(i)),q:mix(-s(w)*c(O)-c(w)*s(O)*c(i),-s(w)*s(O)+c(w)*c(O)*c(i),c(w)*s(i))}}).sort((x,y)=>y.a-x.a);
      self.dispatchEvent(new Event('ctl'));dirty=true}).catch(()=>setTimeout(()=>{this.ask=0;dirty=true},8000))},
  /* where a star is on its ellipse: solves Kepler's equation */
  E(o,t){let M=((t-o.tp)/o.P%1+1.5)%1-.5;M*=T;let E=o.e>.8?Math.PI*Math.sign(M||1)*Math.min(1,Math.abs(M)*2+.05):M;for(let i=0;i<60;i++){const d=(E-o.e*Math.sin(E)-M)/(1-o.e*Math.cos(E));E-=cl(d,-1,1);if(Math.abs(d)<1e-10)break}return E},
  at(o,E){return o.p.clone().multiplyScalar(Math.cos(E)-o.e).addScaledVector(o.q,Math.sqrt(1-o.e*o.e)*Math.sin(E)).multiplyScalar(o.a*AU)},
  /* distance (Sun to Earth = 1) and speed (km/s) */
  how(o,t=this.t){const r=o.a*(1-o.e*Math.cos(this.E(o,t)));return{r,v:Math.sqrt(4*Math.PI**2*this.M*(2/r-1/o.a))*4.74047}},
  star(n){return this.D&&this.D.find(o=>o.name===n)},
  draw(relB,s,scr,pin,lab){const f=fl&&fl.from!==cur&&this.on(fl.from)?fl.from:null,me=this.on(cur)?cur:f;if(!me)return;this.load();if(!this.D)return;const B=BY['sagittarius-a'],C=relB(B.b),al=ss(L,11.7,12.7)*(1-ss(L,16.3,17.2))*(this.on(cur)?f||!fl?1:ss(fl.e,.5,1):1-ss(fl.e,.2,.7));if(al<.01||C.length()>20)return;
    const hero=me.ss&&me.ss!=='all'?me.ss:null,P=v=>scr(C.clone().addScaledVector(v,s));g.lineCap='round';g.lineJoin='round';
    for(const o of this.D){const big=o.a*AU*s*V;if(big<5||big>2.4e4)continue;const h=o.name===hero,k=al*(hero?h?1:.2:me.ss?1:.45)*(o.a>1e4?.45:1),E0=this.E(o,this.t),n=Math.round(cl(big*.5,60,220));
      g.strokeStyle=o.c;g.globalAlpha=k*(h?.42:.26);g.lineWidth=h?1.6:1;g.beginPath();let up=1;for(let i=0;i<=n;i++){const q=P(this.at(o,i/n*T));if(!q.ok){up=1;continue}up?g.moveTo(q.x,q.y):g.lineTo(q.x,q.y);up=0}g.stroke();
      /* a bright tail where it has just been */let last=null;const m=h?40:22,span=h?2.1:1.5;for(let i=0;i<=m;i++){const q=P(this.at(o,E0-span*(1-i/m)));if(last&&last.ok&&q.ok){g.globalAlpha=k*.9*(i/m)**1.8;g.lineWidth=(h?3.2:2)*(.35+.65*i/m);g.beginPath();g.moveTo(last.x,last.y);g.lineTo(q.x,q.y);g.stroke()}last=q}
      const p=C.clone().addScaledVector(this.at(o,E0),s),q=scr(p);if(!q.ok)continue;const r=(h?1.35:1)*cl(1.6+(17.5-o.m)*.38,1.5,4.2)*(o.name==='S301'?1.35:1),G=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r*3.6);G.addColorStop(0,'#fff');G.addColorStop(.24,o.c);G.addColorStop(.3,o.c+'88');G.addColorStop(1,o.c+'00');g.globalAlpha=Math.min(1,k*1.25);g.fillStyle=G;g.beginPath();g.arc(q.x,q.y,r*3.6,0,T);g.fill();
      const pg=BY[{S2:'s2',S301:'s301'}[o.name]];if(al>.6&&big>(pg?16:70)&&(h||!hero||pg))lab(o.name,p,15,(h?9e5:pg?5e5:3e4-o.a),pg||0,h||pg?'#ffe48a':'#cfd8ea')}
    g.globalAlpha=1;const px=B.size*s*V;if(px<8&&me!==B){const q=scr(C);if(q.ok){const G=g.createRadialGradient(q.x,q.y,0,q.x,q.y,13);G.addColorStop(0,'#000');G.addColorStop(.2,'#000');G.addColorStop(.27,'#ffb45e');G.addColorStop(.5,'rgba(255,140,50,.3)');G.addColorStop(1,'rgba(255,120,30,0)');g.globalAlpha=al;g.fillStyle=G;g.beginPath();g.arc(q.x,q.y,13,0,T);g.fill();g.globalAlpha=1;lab(B.name,C,-19,8e5,B,'#ffc58a')}}},
  look(){const d=BY['sagittarius-a'].b.clone().normalize().negate();return[d,perpAt(BY['sagittarius-a'],d,0)]}};
D.sstars=()=>{};
CTL.sstars={range:()=>[1992,2036,.02],get:()=>SS.t,
  set(t){SS.t=cl(t,1992,2036);t=SS.t;SS.load();const y=Math.floor(t),mo=['January','February','March','April','May','June','July','August','September','October','November','December'][Math.min(11,Math.floor((t-y)*12))],when=mo+' '+y;if(!SS.D)return[when,'Loading the orbits…'];
    const n=x=>(+x.toPrecision(3)).toLocaleString('en');if(cur.ss!=='all'){const h=SS.how(SS.star(cur.ss));return[when,`${cur.ss} is ${n(h.r)} times as far from the black hole as Earth is from the Sun, and moving at ${n(h.v)} km a second.`]}
    let b=null;for(const o of SS.D){const h=SS.how(o);if(!b||h.v>b.v)b={v:h.v,o}}return[when,`The fastest here is ${b.o.name}, at ${n(b.v)} km a second.`]},
  rate(){if(!SS.D||cur.ss==='all')return 1.5;const o=SS.star(cur.ss),h=SS.how(o);return(cur.ss==='S301'?.6:.95)*cl((h.r/o.a)**1.2,.006,1)},
  views:e=>e.ss==='all'?[['As seen from Earth',0],['From the side',1],['Closest stars',0,14.75],['Today','now']]:[['As seen from Earth',0],['From the side',1],['Closest approach','peri'],['Today','now']],
  view(v){if(v[1]==='now'){ctl(NOW);return}if(v[1]==='peri'){const o=SS.star(cur.ss);if(o){let t=o.tp;while(t+o.P<=2036&&t<NOW-o.P)t+=o.P;ctl(t-.12*(cur.ss==='S301'?.4:1));ZT={L:lg(o.a*(1-o.e)*AU*(cur.ss==='S301'?26:9))}}return}yaw=v[1]?Math.PI/2:0;tilt=v[1]?-.18:0;ZT={L:v[2]||cur.L}}};
