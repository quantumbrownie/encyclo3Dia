/* Satellite photos of the whole Earth, laid on the close-up map as the view comes near. They come from EOX a small square (tile) at a time,
   and each one is brought to the colours of the globe before it is shown. See "Photos of the whole Earth" in docs/how-it-works.md. */
const PHOTOS={T:new Map(),N:new Map(),tone:null,asked:0,busy:0,bad:0,until:0,ready:[],MAX:14,AT:6,KEEP:260,
  url:(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`,
  /* the pages that keep their own ground. While the service can't be reached, the drawn map stays */
  can(){return!!cur&&cur.model!=='land'&&!cur.globe&&!cur.time&&performance.now()>=this.until},
  /* how to change the colours, from tools/data/earth-photos/make.py: land, sea and where there is sea, on top of each other */
  start(){if(this.asked)return;this.asked=1;fetch('img/earth/photo_tone.webp').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(b=>{const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);this.tone={d:x.getImageData(0,0,b.width,b.height).data,w:b.width,h:b.height/3};b.close();
      const T=this.lut=new Uint8Array(65536);for(let v=0;v<256;v++)for(let i=0;i<256;i++)T[v*256+i]=v<128?i*(1-(1-v/128)*i/255):255*(i/255)**(1-(v-128)/254);this.pump()}).catch(()=>setTimeout(()=>{this.asked=0},8000))},
  /* where a latitude is on the square world map that the tiles are cut from, from 0 at the top to 1, and back */
  down:la=>(1-Math.asinh(Math.tan(la*rad))/Math.PI)/2,up:v=>Math.atan(Math.sinh(Math.PI*(1-2*v)))/rad,
  /* the tiles for one patch of map, and for each the best picture there is so far: its own, or part of a coarser one */
  plan(p,L,X0,Y1,dx,dy,kx,ky){this.start();const N=p.px,z=cl(Math.round(Math.log2(kx*360/256))-(p.k>2||p.k>1&&L<=5.6?1:0),3,this.MAX),n=2**z,o=[],want=[];let full=true;
    const c0=Math.floor((X0+180)/360*n),c1=Math.floor((X0+2*dx+180)/360*n),r0=Math.max(0,Math.floor(this.down(Math.min(84,Y1))*n)),r1=Math.min(n-1,Math.floor(this.down(Math.max(-84,Y1-2*dy))*n));
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const X=Math.round((c/n*360-180-X0)*kx),W=Math.round(((c+1)/n*360-180-X0)*kx)-X,ya=(Y1-this.up(r/n))*ky,yb=(Y1-this.up((r+1)/n))*ky,far=Math.hypot(X+W/2-N/2,(ya+yb)/2-N/2);if(far-W*.71>N/2)continue;/* outside the round patch */
      const x=((c%n)+n)%n;let i=null,d=0;for(;d<=z-3&&d<7;d++){const t=this.T.get((z-d)+'/'+(x>>d)+'/'+(r>>d));if(t&&t.c){t.at=performance.now();i=t.c;break}}
      if(d)want.push({z,x,y:r,k:z+'/'+x+'/'+r,far:far/N});if(!i){full=false;continue}o.push({i,X,W,r,n,d,sx:(x&(1<<d)-1)*(256>>d),sy:(r&(1<<d)-1)*(256>>d)})}
    this.N.set(p,want);this.pump();return{o,full}},
  paint(x,P,Y1,ky,a){x.save();x.globalAlpha=a;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';for(const t of P.o){const s=256>>t.d,q=t.n<64?16:t.n<512?4:1;for(let j=0;j<q;j++){const A=Math.round((Y1-this.up((t.r+j/q)/t.n))*ky),B=Math.round((Y1-this.up((t.r+(j+1)/q)/t.n))*ky);if(B>A)x.drawImage(t.i,t.sx,t.sy+j*s/q,s,s/q,t.X,A,t.W,B-A)}}x.restore()},
  /* ask for what the view needs now, the coarsest and the middle first. What an earlier view needed is forgotten */
  pump(){if(!this.tone||this.busy>=this.AT)return;const now=performance.now();if(now<this.until)return;const w=[...this.N.values()].flat().filter(t=>!this.T.has(t.k)).sort((a,b)=>a.z-b.z||a.far-b.far);
    for(const t of w){if(this.busy>=this.AT)break;if(this.T.has(t.k))continue;const e={at:now};this.T.set(t.k,e);this.busy++;const i=new Image();i.crossOrigin='anonymous';
      const end=()=>{clearTimeout(late);i.onload=i.onerror=null;this.busy--},no=()=>{end();i.src='';e.no=1;setTimeout(()=>this.T.delete(t.k),20000);/* the service is away: show the drawn map, and try again in two minutes */if(++this.bad>5){this.bad=0;this.until=performance.now()+12e4;this.N.clear();CITY.redraw();setTimeout(()=>CITY.redraw(),121e3)}this.pump()},late=setTimeout(no,15000);
      i.onload=()=>{end();this.bad=0;this.ready.push([t,e,i]);this.work();this.pump()};i.onerror=no;i.src=this.url(t.z,t.x,t.y)}
    if(this.T.size>this.KEEP){const old=[...this.T].filter(([,e])=>e.c).sort((a,b)=>a[1].at-b[1].at);for(const[k]of old.slice(0,this.T.size-this.KEEP))this.T.delete(k)}},
  /* colour the tiles that have arrived, a few milliseconds in each frame */
  work(){if(this.due)return;this.due=1;requestAnimationFrame(()=>{this.due=0;const t0=performance.now();while(this.ready.length&&performance.now()-t0<6){const[t,e,i]=this.ready.shift();e.c=this.match(t,i);e.at=t0;this.fresh=1}if(this.ready.length)this.work();if(this.fresh&&!this.soon)this.soon=setTimeout(()=>{this.soon=0;this.fresh=0;for(const[p,w]of this.N)if(w.some(t=>{const e=this.T.get(t.k);return e&&e.c}))p.L=99;dirty=true},this.ready.length||this.busy?220:30)})},
  /* which parts of a tile are well away from any land on the drawn map: 128 by 128 dots */
  open(t){const M=128,c=this.cut||(this.cut=document.createElement('canvas'));c.width=c.height=M;const x=c.getContext('2d',{willReadFrequently:true}),n=2**t.z,W=t.x/n*360-180,E=W+360/n,N=this.up(t.y/n),S=this.up((t.y+1)/n),kx=M/(E-W),ky=M/(N-S),e=(E-W)*.2,km=cl(3e3*ky/111195,3,40);x.beginPath();
    for(const o of[-360,0,360])for(const r of MAP.land){if(r.x1+o<W-e||r.x0+o>E+e||r.y1<S-e||r.y0>N+e)continue;const P=r.P;let was=0;/* points on the same side outside don't change the shape inside */for(let i=0;i<P.length;i+=2){const X=P[i]+o,Y=P[i+1],a=X<W-e?1:X>E+e?2:0,b=Y<S-e?4:Y>N+e?8:0;const q=a|b;if(i&&q&&q===was&&i<P.length-2)continue;was=q;const u=(X-W)*kx,v=(N-Y)*ky;i?x.lineTo(u,v):x.moveTo(u,v)}x.closePath()}
    x.fill('evenodd');x.lineWidth=km*2;x.lineJoin='round';x.stroke();return x.getImageData(0,0,M,M).data},
  /* one tile in the colours of the globe. The tone map is coarse, so it is read at 17 by 17 points and drawn out between them */
  match(t,i){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,S,S);const I=x.getImageData(0,0,S,S),D=I.data,{d,w,h}=this.tone,n=2**t.z,G=16,Q=S/G,V=new Float32Array((G+1)*(G+1)*7);
    for(let b=0;b<=G;b++){const v=cl((90-this.up((t.y+b/G)/n))/180*h-.5,0,h-1.001),v0=v|0,fv=v-v0;for(let a=0;a<=G;a++){const u=((t.x+a/G)/n*w-.5+w)%w,u0=u|0,u1=(u0+1)%w,fu=u-u0,o=(b*(G+1)+a)*7,at=(k,q)=>{const r=(v0+k*h)*w,s=r+w;return(d[(r+u0)*4+q]*(1-fu)+d[(r+u1)*4+q]*fu)*(1-fv)+(d[(s+u0)*4+q]*(1-fu)+d[(s+u1)*4+q]*fu)*fv};for(let q=0;q<3;q++){V[o+q]=at(0,q);V[o+3+q]=at(1,q)}V[o+6]=at(2,1)/255}}
    let hi=0;for(let o=6;o<V.length;o+=7)hi=Math.max(hi,V[o]);const far=hi>.3&&MAP?this.open(t):null;const A=new Float32Array(7),E=new Float32Array(7),F=this.lut;
    for(let y=0;y<S;y++){const gy=y/Q|0,fy=y/Q-gy;for(let gx=0;gx<G;gx++){const o=(gy*(G+1)+gx)*7,s=o+(G+1)*7;for(let q=0;q<7;q++){const l=V[o+q]*(1-fy)+V[s+q]*fy,r=V[o+7+q]*(1-fy)+V[s+7+q]*fy;A[q]=l;E[q]=(r-l)/Q}
      for(let j=0,k=(y*S+gx*Q)*4;j<Q;j++,k+=4){const r=D[k],g=D[k+1],b=D[k+2];let m=0;const s=A[6];/* near a coast, dark blue is water; shaded hills are bluish too, so further inland it has to be bluer. Out at sea, everything dark is water */if(s>.02&&r<100){m=cl(s*12,0,1)*cl((b-r-9-14*cl(1-2*s,0,1))/11,0,1)*cl((80-r)/30,0,1)*cl((b-g+8)/10,0,1);if(s>.3&&far)m=Math.max(m,(1-far[((y>>1)*128+((gx*Q+j)>>1))*4+3]/255)*cl((s-.3)*5,0,1)*cl((100-r)/30,0,1)*cl((130-g)/40,0,1))}const f=m?cl(.94+(r+g+b)/1800,.95,1.06):0;
        D[k]=F[(A[0]|0)*256+r]*(1-m)+A[3]*f*m;D[k+1]=F[(A[1]|0)*256+g]*(1-m)+A[4]*f*m;D[k+2]=F[(A[2]|0)*256+b]*(1-m)+A[5]*f*m;for(let q=0;q<7;q++)A[q]+=E[q]}}}
    x.putImageData(I,0,0);return c}};
