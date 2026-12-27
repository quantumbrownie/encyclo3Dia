def sub(p,L):
    s=open(p).read()
    for a,b in L:
        assert a in s,(p,a[:80]);s=s.replace(a,b,1)
    open(p,'w').write(s)
sub('enc/models.js',[
("  load(){if(this.on)return;this.on=1;fetch('data/artemis.json')","  load(e){if(this.id!==e.id){this.sync(0);const f=e.flight;this.id=e.id;this.on=0;this.d=null;this.O=null;this.ep=Date.parse(f.epoch);this.t=f.t;this.C=v3(...f.C);this.N=v3(...f.N).normalize();this.R=v3(...f.R).normalize()}if(this.on)return;this.on=1;const id=e.id;fetch('data/'+e.flight.file+'.json')"),
(".then(d=>{this.d=d;const K=d.orion;",".then(d=>{if(this.id!==id)return;this.d=d;const K=d.orion;"),
("const n=Math.max(4,Math.ceil(","const n=Math.max(K.length>400?1:4,Math.ceil("),
("const e=BY['artemis-2'];if(!this.d||!e)return;","const e=BY[this.id];if(!this.d||!e)return;"),
("e.q=new THREE.Quaternion().setFromUnitVectors(UP,this.sun.clone().negate());","e.q=new THREE.Quaternion().setFromUnitVectors(UP,e.flight.side?this.sun.clone().cross(this.N).normalize():this.sun.clone().negate());if(e.G)e.G.traverse(x=>{if(x.name==='lm')x.visible=t<e.flight.lm});"),
("(Date.UTC(2026,3,1,22,35,12)/864e5","(this.ep/864e5"),
("D.voyager=G=>{","""/* Apollo command and service module (+y is the nose), with the lunar module docked in front until the landing */
const lunarModule=(P,can,box,low=1)=>{const au=mat('#c08a32',{roughness:.35,metalness:.45}),g=mat('#9aa0a8',{roughness:.5,metalness:.25}),k=mat('#23262c',{roughness:.5}),w=mat('#d5d8dc',{roughness:.5});if(low){const o=mesh(P,new THREE.CylinderGeometry(2.1,2.1,1.65,8),au,[0,2.35,0]);o.rotation.y=Math.PI/8;can([0,1.5,0],[0,.75,0],.35,k,.75,P);for(let i=0;i<4;i++){const a=i/4*T,c=Math.cos(a),s=Math.sin(a);can([c*2,3.1,s*2],[c*4.3,.25,s*4.3],.09,au,.09,P);can([c*1.95,1.6,s*1.95],[c*3.75,.95,s*3.75],.05,au,.05,P);for(const e of[-.42,.42])can([Math.cos(a+e)*2.05,3,Math.sin(a+e)*2.05],[c*3.6,1.1,s*3.6],.045,au,.045,P);can([c*4.3,.06,s*4.3],[c*4.3,.24,s*4.3],.47,g,.36,P)}for(let i=0;i<8;i++)box(4.02-i*.23,.62+i*.3,0,.05,.05,.5,g,P)}
  const y=3.2;box(-.1,y+1.15,0,2,2,2.7,g,P);const c=can([.3,y+1.35,0],[1.75,y+1.35,0],1.16,w,1.08,P);box(1.72,y+.55,0,.12,.85,.85,k,P);for(const z of[-1,1]){const q=box(1.72,y+1.62,z*.52,.12,.5,.44,k,P);q.rotation.x=z*.5;can([-.6,y+.95,z*1.2],[-.6,y+.95,z*1.95],.62,au,.5,P)}box(-1.55,y+1.1,0,1,1.5,1.9,k,P);can([0,y+2.1,0],[0,y+2.65,0],.45,w,.42,P);for(const a of[.79,2.36,3.93,5.5]){const x=Math.cos(a)*1.95,z=Math.sin(a)*1.95;can([x*.6,y+1.45,z*.6],[x,y+1.45,z],.04,g,.04,P);for(const e of[[0,.22,0],[0,-.22,0],[.22,0,0],[0,0,.22]])can([x,y+1.45,z],[x+e[0],y+1.45+e[1],z+e[2]],.03,k,.09,P)}{const q=can([.2,y+3.1,.95],[.36,y+3.16,1.05],.33,w,.1,P)}can([-.5,y+2.2,-.7],[-.5,y+2.9,-.7],.03,g,.03,P)};
D.csm=G0=>{const{G,can,box}=craftKit(G0,19,0),w=mat('#dfe2e6',{roughness:.35,metalness:.25}),si=mat('#b4bac2',{roughness:.25,metalness:.45}),g=mat('#7c838c',{roughness:.5}),k=mat('#1a1d22',{roughness:.3}),c=(a,b,r,m,r2=r)=>can([0,a,0],[0,b,0],r,m,r2);c(-1,3.4,1.95,w);c(-1.05,-.95,1.98,g);c(3.4,3.55,1.93,g);c(3.55,6.4,1.95,si,.42);c(6.4,6.75,.42,g,.38);c(-1.5,-1,.75,k,1.1);c(-3.9,-1.5,1.2,g,.4);for(let i=0;i<6;i++){const a=i/6*T;box(Math.cos(a)*1.95,1.2,Math.sin(a)*1.95,.05,4.3,.05,g).rotation.y=-a}for(let i=0;i<4;i++){const a=i/4*T+.4,x=Math.cos(a),z=Math.sin(a),q=box(x*1.97,2.4,z*1.97,.06,1,.8,si);q.rotation.y=-a;for(const e of[-.3,.3])can([x*2,2.4,z*2],[x*2.2,2.4+e,z*2.2],.04,k,.13)}for(const a of[.5,1.1,-.1]){const r=1.3,q=box(Math.cos(a)*r,4.75,Math.sin(a)*r,.06,.32,.32,k);q.rotation.set(0,-a,.49,'YXZ')}
  can([1.6,-.9,1.2],[2.9,-1.2,2.1],.05,g);for(const[x,z]of[[0,0],[.75,0],[-.38,.62],[-.38,-.62]])can([2.95+x*.3,-1.2+x,2.15+z],[3.1+x*.3,-1.25+x,2.3+z],.12,w,.4);
  const P=new THREE.Group();P.name='lm';G.add(P);P.position.y=12.6;P.rotation.x=Math.PI;lunarModule(P,can,box)};
/* Eagle on the Moon, with the flag, the camera and the experiments */
D.eagle=G0=>{const{G,can,box}=craftKit(G0,9.4,.75),g=mat('#b9bec6',{roughness:.5}),w=mat('#eceef0',{roughness:.7,side:THREE.DoubleSide}),k=mat('#2a2d33');lunarModule(G,can,box);
  const F=new THREE.Group();G.add(F);F.position.set(7.4,0,4.4);F.rotation.y=.5;can([0,0,0],[0,2.2,0],.025,g,.025,F);can([0,2.18,0],[1.25,2.18,0],.015,g,.015,F);const c=document.createElement('canvas');c.width=190;c.height=100;const x=c.getContext('2d');for(let i=0;i<13;i++){x.fillStyle=i%2?'#f2f2f0':'#b22234';x.fillRect(0,i*100/13,190,100/13+1)}x.fillStyle='#3c3b6e';x.fillRect(0,0,76,54);x.fillStyle='#fff';for(let r=0;r<9;r++)for(let q=0;q<(r%2?5:6);q++)x.fillRect(5+q*12.6+(r%2?6.3:0),4+r*5.5,2.6,2.6);const g2=new THREE.PlaneGeometry(1.22,.76,16,1),p=g2.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*13)*.035);g2.computeVertexNormals();mesh(F,g2,new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide,roughness:.8}),[.63,1.78,0]);
  /* television camera, seismometer and laser mirrors */const V=[9.5,0,-9];for(let i=0;i<3;i++)can([V[0],1.1,V[2]],[V[0]+Math.cos(i*2.1)*.6,0,V[2]+Math.sin(i*2.1)*.6],.02,g);box(V[0],1.2,V[2],.35,.2,.2,w);{const q=box(-9.5,.5,-13,1,.12,1,g);q.rotation.x=.4;box(-9.5,.2,-13,.5,.4,.5,k)}box(-11.5,.35,-8,.5,.5,.5,g);for(const s of[-1,1]){const q=box(-11.5,.45,-8+s*.95,.6,.03,1.3,mat('#24345e'));q.rotation.x=s*.35}
  /* footprints */const d=mat('#6f6c66',{roughness:1}),fp=(x,z,a)=>{const q=box(x,.012,z,.33,.012,.13,d);q.rotation.y=a};let s=3;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(const[A,B,n]of[[[4.6,0],[7.2,4.2],16],[[4.8,.2],[9.3,-8.6],30],[[4,-1],[-9,-12.4],46],[[-9.5,-12.5],[-11,-8.3],12],[[7.4,4.6],[5,.3],14]])for(let i=0;i<n;i++){const t=i/n;fp(A[0]+(B[0]-A[0])*t+(R()-.5)*.5,A[1]+(B[1]-A[1])*t+(R()-.5)*.5,-Math.atan2(B[1]-A[1],B[0]-A[0])+(R()-.5)*.5)}for(let i=0;i<60;i++)fp(4.9+(R()-.3)*2.6,(R()-.5)*4,R()*6)};D.eagle.base=0;
D.voyager=G=>{""")])
sub('enc/engine.js',[
("else MISSION.load();","else MISSION.load(e);"),
("if(L>8.2&&a>.5)for(let d=1;d<9;d++)","if(L>8.2&&a>.5)for(let d=1;d*24<M.z;d++)"),
("if(v.length()<1e8||hid(p))continue;","if(v.length()<1e8||hid(p)||v.distanceTo(M.at(M.d.moon,d*24))<1e7)continue;"),
("lab('Orion',relB(M.O),-18","lab(cur.flight.craft,relB(M.O),-18"),
("lab(e.mission?'Orion':e.name","lab(e.mission?e.flight.craft:e.name"),
("  run(M.moonway,","""  if(cur.flight.loops&&L<8.3&&M.O.distanceTo(M.M)<2.5e7){const o=[],q=[];for(let t=M.t-4;t<=M.t+4;t+=.03){if(t<M.a||t>M.z)continue;const v=M.at(M.d.orion,t).sub(M.at(M.d.moon,t));if(v.length()<9e7)(t<=M.t?o:q).push(v.add(M.M))}run([M.O,...q],'#fff',1.4,.45);run([...o,M.O],'#ffd84a',2.4,1);if(L>3&&pin(relB(M.O),6,'#ffd84a',1))lab(cur.flight.craft,relB(M.O),-18,2e6,0,'#ffd84a');return}
  run(M.moonway,"""),
])
s=open('enc/app.js').read()
a=s.index("const STAGE=[[25.23");b=s.index("function flight(t){");s=s[:a]+s[b:]
for x,y in [("new Date(Date.UTC(2026,3,1,22,35,12)+t*36e5)","new Date(MISSION.ep+t*36e5)"),("let s=STAGE.find(","let s=e_().flight.stages.find("),("function flight(t){","const e_=()=>BY[MISSION.id];\nfunction flight(t){"),
("if(MISSION.t>=217.2)flight(3.4);","if(MISSION.t>=MISSION.z-.06)flight(MISSION.a);"),("if(MISSION.t>=217.27)return launch(0);","if(MISSION.t>=MISSION.z-.005)return launch(0);"),
("*(L>8?5:1.2)*(","*(L>8?5:1.2)*(cur.flight.loops&&L>8&&MISSION.O&&MISSION.O.distanceTo(MISSION.M)<3e6?.9:"),
("if(v==='moon'){launch(0);flight(119.7)}","if(v==='site'){visit(BY['tranquility-base']);return}if(v==='moon'){launch(0);flight(cur.flight.moonT)}"),
("v==='moon'?7.62:1.52","v==='moon'?cur.flight.moonL||7.62:1.52"),
("w.min=3.4;w.max=217.27;w.step=.05;w.setAttribute('aria-label','Hours after launch');flight(MISSION.t)","$('trip').innerHTML=e.flight.views.map(([n,v])=>`<button data-v=\"${v}\">${n}</button>`).join('');MISSION.load(e);w.min=MISSION.a||0;w.max=MISSION.z||217;w.step=.02;w.setAttribute('aria-label','Hours after launch');flight(MISSION.t)"),
("if(cur&&cur.mission)flight(MISSION.t);","if(cur&&cur.mission){const w=$('when');w.min=MISSION.a;w.max=MISSION.z;flight(MISSION.t)}")]:
    assert y is not None and x in s,x[:60];s=s.replace(x,y,1)
s=s.replace("ss(r,1.5e7,1.4e8)));if(MISSION","ss(r,1.5e7,1.4e8)));if(MISSION")
open('enc/app.js','w').write(s)
