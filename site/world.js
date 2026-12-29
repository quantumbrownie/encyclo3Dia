/* The outlines for the close-up map of Earth: coasts, borders, rivers, lakes and towns. See "The close-up map" in docs/how-it-works.md.
   The Earth is cut into squares of 10 by 10 degrees. One light file has them all, for the view from high up. The full outlines come by the square, where someone is looking.
   Both are made by tools/data/space/cut.mjs. */
const WORLD={S:10,FINE:1500,/* below this many metres in a dot of the drawing, the light map would look rough */
  on:0,light:new Map(),full:new Map(),ask:new Map(),has:null,KEYS:['land','urban','lake','river','border'],
  /* the outlines of a square, as degrees, each with the box around it */
  open(c,q){const o={};for(const k of this.KEYS)o[k]=(c[k]||[]).map(r=>{const P=new Float32Array(r.length);let x=0,y=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<r.length;i+=2){x+=r[i];y+=r[i+1];const X=x/q,Y=y/q;P[i]=X;P[i+1]=Y;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}return{P,x0,x1,y0,y1}});return o},
  load(f,to,hold){let p=this.ask.get(f);if(p)return p;p=fetch('data/map/'+f+'.json').then(r=>{if(r.status===404)return{[f.replace('-',',')]:{}};if(!r.ok)throw 0;return r.json()});if(hold)PIC.hold(p);
    this.ask.set(f,p=p.then(d=>{for(const k in d)if(k!=='q')to.set(k,this.open(d[k],d.q));this.on=1;if(f==='world')this.all=1;patches.forEach(p=>p.L=99);dirty=true}).catch(()=>{setTimeout(()=>{this.ask.delete(f);dirty=true},4000)}));return p},
  world(hold=true){return this.load('world',this.light,hold)},
  /* the squares under a piece of the map: its middle, and how far it goes to each side, in degrees. Near a pole, dy is measured from the middle in every direction */
  under(lat,lon,dx,dy,pole){const S=this.S,out=[];let a=lat-dy,b=lat+dy,w=dx;
    if(pole){const r=dy*1.42,co=90-Math.abs(lat),lo=90-co-r;a=pole>0?lo:-90;b=pole>0?90:-lo;w=co>r?Math.asin(r/co)/rad:180}
    const j1=Math.min(180/S-1,Math.floor((b+90)/S)),i0=Math.floor((lon-w+180)/S),i1=w>=180?i0+360/S-1:Math.min(i0+360/S-1,Math.floor((lon+w+180)/S)),n=360/S;
    for(let j=Math.max(0,Math.floor((a+90)/S));j<=j1;j++)for(let i=i0;i<=i1;i++)out.push(((i%n+n)%n)+','+j);return out},
  /* the outlines to draw a piece of the map with, where a dot is m metres wide. Nothing while a square of it is still missing. With sure, a square that should be a full one doesn't count until it is */
  at(lat,lon,dx,dy,m,pole,sure){this.has=this.has||new Set((self.SITE.map||'').split(' ').map(k=>k.replace('-',',')));
    const fine=m<this.FINE,L=[];let gap=0;for(const k of this.under(lat,lon,dx,dy,pole)){if(this.has.size>1&&!this.has.has(k))continue;
      const f=this.full.get(k);if(f&&fine){L.push(f);continue}if(fine)this.load(k.replace(',','-'),this.full,true);if(fine&&sure){gap=1;continue}const l=this.light.get(k)||f;l?L.push(l):this.all||(gap=1)}
    if(gap){if(!fine)this.world();return null}
    const o={};for(const k of this.KEYS)o[k]=L.flatMap(c=>c[k]);return o},
  /* a page is about to open. Close to the ground it needs only the squares around it, and the light map can follow */
  ahead(e){const a=e.on,low=a&&a[0]==='earth'&&e.L<5;if(low)for(const p of patches){const dy=p.k*10**e.L/111195;this.at(a[1],a[2],Math.min(dy/Math.max(.06,Math.cos(a[1]*rad)),150),dy,2*p.k*10**e.L/p.px,Math.abs(a[1])>74?Math.sign(a[1]):0)}
    if(low&&!cur)PIC.rest(6000).then(()=>this.world(false));else this.world()},
  /* the edge of a square isn't a coast, so no line is drawn along it */
  seam(P,i){return P[i]===P[i-2]&&P[i]%10===0||P[i+1]===P[i-1]&&P[i+1]%10===0}};
