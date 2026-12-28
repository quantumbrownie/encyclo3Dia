/* What sections.js can show about how a world moves: a year of seasons, and a moon's laps of its planet. Settings are described in docs/how-it-works.md. */
const PATHS={WIDE:3.4,year:0,
  note:{seasons:'The Sun is where it really is as seen from here in each year, but far closer and smaller than in life. A whole year of this world passes in about half a minute.',
    laps:'The orbits are to scale, and seen from the side. Everything moves thousands of times faster here than in life.'},
  /* the way from this world to the Sun in some year, from the page's own orbit */
  sun(e,year){const[a,x,i,l,om,O,n]=e.el,M=((l+n*(year-2000)*365.25-om)%360)*rad;let E=M;for(let k=0;k<12;k++)E=M+x*Math.sin(E);return plane(a,x,i,om,O,E).normalize().negate()},
  /* where to stand so that the Sun goes round level with us, and the world leans to one side */
  stand(e){const b=e.axis.clone().cross(UP).normalize().multiplyScalar(Math.cos(.3)).addScaledVector(UP,Math.sin(.3)).applyQuaternion(e.q.clone().invert()),la=Math.asin(b.y)/rad,lo=Math.atan2(-b.z,b.x)/rad;return[SECTION.away(lo),((FACE[e.id]||[8,0])[0]-la)*rad]},
  /* before each frame. Says whether anything moved */
  tick(e,dt,show){const M=SECTION.mix;if(e.seasons){const S=e.seasons;if(!M.seasons||this.year<S.from||this.year>S.from+S.years)this.year=S.from;if(show==='seasons'){if(calm)this.year=S.still;else{this.year+=dt/28e3*S.years;if(this.year>=S.from+S.years)this.year-=S.years}}}
    if(!e.laps&&!e.jets?.drift)return show==='seasons'&&!calm;if(show==='laps'&&!calm)SECTION.orbits(dt,BY[e.parent]);
    /* the view slides over to the planet, and stays there while the moon goes round. For a plume in the wind it slides to where the plume rises */
    if(e===cur)e.pan=M.laps?BY[e.parent].b.clone().sub(e.b).multiplyScalar(ss(M.laps,0,1)):e.jets?.drift&&M.jets?this.spot(e).multiplyScalar(ss(M.jets,0,1)):null;return!calm&&M.laps>0},
  spot(e){const A=e.jets.at,q=v3();for(const[la,lo]of A)q.add(onBall(la,lo));return q.normalize().multiplyScalar(e.size/2).applyQuaternion(e.q)},
  /* sunlight from where the Sun is, and little else */
  light(){const e=SECTION.e,k=ss(SECTION.mix.seasons,0,1);if(e&&e===cur&&e.jets?.drift)/* dark plumes need bright ground behind them */hemi.intensity*=1+1.6*ss(SECTION.mix.jets,0,1);if(!k||e!==cur)return;sunL.position.normalize().lerp(this.sun(e,this.year),k).normalize();hemi.intensity*=1-.78*k},
  lanes(e){if(e.lanes)return e.lanes;const P=BY[e.parent],R=e.orbit[0],L=ENT.filter(m=>m.orbit&&m.parent===P.id&&m.orbit[0]<R*1.5).map((m,i)=>[[...Array(161)].map((_,k)=>onOrbit(m,P,k/160*T).multiplyScalar(m.orbit[0]/R)),m===e?[1,.66,.16]:[.36,.64,1],m===e?5:3,m===e?1:.8,i*.3]);
    /* and the way the planet spins */const r=P.size*.66/R;L.push([[...Array(97)].map((_,k)=>v3(Math.cos(k/96*T),0,-Math.sin(k/96*T)).multiplyScalar(r).applyQuaternion(P.q)),[.36,.64,1],2,1,0]);return e.lanes=GIANT.ribbons(L,3,.22)},
  draw(e,p,d,a){const k=SECTION.mix.laps;if(!e.laps||!k)return;const F=this.lanes(e),P=BY[e.parent];F.u.t.value=(this.t=(this.t||0)+(calm?0:.016));F.u.still.value=calm?1:0;F.u.res.value.set(W,H);F.u.w.value=F.w*cl(V/560,.6,1.2);put(F.G,p.clone().addScaledVector(P.b.clone().sub(e.b),d/e.size),e.orbit[0]*d/e.size,a*ss(k,0,1))},
  marks(e,p,d,show,scr,lab){if(show==='laps'&&SECTION.mix.laps>.6){lab(e.name,p,18,9e4,0,'#ffc65c');return}
    if(show!=='seasons'||SECTION.mix.seasons<.5)return;const C=cam.position,s=this.sun(e,this.year),R=d*1.22,hid=q=>{const v=q.clone().sub(C),l=v.length(),c=p.clone().sub(C);v.divideScalar(l);const t=c.dot(v);return t>0&&t<l&&c.lengthSq()-t*t<d*d*.248},o=scr(p);g.save();g.globalAlpha=ss(SECTION.mix.seasons,.5,1);g.lineCap='round';
    /* the Sun's path, level with the world's own path round it */
    const N=120,at=i=>p.clone().addScaledVector(this.sun(e,this.year+i/N*e.seasons.years),R);g.strokeStyle='#ffd84a';g.lineWidth=1.4;for(let i=0,b=at(0);i<N;i++){const a=b;b=at(i+1);if(i%2||hid(a)||hid(b))continue;const u=scr(a),v=scr(b);g.beginPath();g.moveTo(u.x,u.y);g.lineTo(v.x,v.y);g.stroke()}
    /* the line it spins round */
    g.strokeStyle='#fff';g.lineWidth=2;for(const k of[1,-1]){const n=e.axis.clone().multiplyScalar(k),q=[.5,.68].map(r=>p.clone().addScaledVector(n,d*r)),u=scr(q[0]),v=scr(q[1]);if(!hid(q[1])){g.beginPath();g.moveTo(u.x,u.y);g.lineTo(v.x,v.y);g.stroke();lab(k>0?'North pole':'South pole',q[1],16,9e4)}}
    const S=p.clone().addScaledVector(s,R);if(!hid(S)){const q=scr(S),r=cl(V*.03,11,22),h=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r);h.addColorStop(0,'#fff');h.addColorStop(.3,'#ffe48a');h.addColorStop(.45,'#ffc83c88');h.addColorStop(1,'#ffb01000');g.fillStyle=h;g.beginPath();g.arc(q.x,q.y,r,0,T);g.fill();lab('Sun',S,r+8,9e4,0,'#ffe48a')}
    const up=e.axis.clone().applyQuaternion(cam.quaternion.clone().invert()),la=Math.asin(cl(s.dot(e.axis),-1,1)),top=Math.acos(Math.abs(cl(e.axis.dot(UP),-1,1))),k=Math.sin(la)/Math.sin(top),say=k>.8?'Sunlight on the north pole':k<-.8?'Sunlight on the south pole':Math.abs(k)<.3?'Sunlight on the equator':'',y=o.y+Math.min(V*.4,d*V*.5*o.k+64+24*Math.abs(up.y));g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#04070dcc';
    for(const[t,f,z,c]of[[String(Math.floor(this.year)),'600 20px',0,'#ffd84a'],[say,'400 14px',21,'#fff']]){g.font=f+' Archivo,system-ui,sans-serif';g.lineWidth=4;g.strokeText(t,o.x,y+z);g.fillStyle=c;g.fillText(t,o.x,y+z)}g.restore()}};
