import fs from 'fs';import * as t from 'topojson-client';import {createRequire} from 'module';const rq=createRequire(import.meta.url);
import {write} from './cut.mjs';
const J=f=>JSON.parse(fs.readFileSync(f));
// rings as flat ints: first point absolute, then deltas, in 1/q degrees
const pack=(r,q,tol)=>{const o=[];let lx=0,ly=0;r.forEach((p,i)=>{const x=Math.round(p[0]*q),y=Math.round(p[1]*q);if(i&&i<r.length-1&&Math.hypot(x-lx,y-ly)<tol)return;if(i&&x===lx&&y===ly)return;o.push(x-(i?lx:0),y-(i?ly:0));lx=x;ly=y});return o};
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
const rings=(fc,q,tol,min=0)=>fc.features.flatMap(f=>polys(f.geometry).flatMap(p=>p.map(r=>pack(r,q,tol)))).filter(r=>r.length>=8+min);
const w=J('node_modules/world-atlas/land-10m.json'),c=J('node_modules/world-atlas/countries-10m.json');
const Q=1000,line=(g)=>g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
const map={q:Q,land:rings(t.feature(w,w.objects.land).type==='FeatureCollection'?t.feature(w,w.objects.land):{features:[t.feature(w,w.objects.land)]},Q,4),
 border:t.mesh(c,c.objects.countries,(a,b)=>a!==b).coordinates.map(r=>pack(r,Q,4)),
 lake:rings(J('tx/raw/lakes.json'),Q,6),
 river:J('tx/raw/rivers.json').features.flatMap(f=>f.geometry?line(f.geometry).map(r=>pack(r,Q,8)):[]).filter(r=>r.length>3),
 urban:rings(J('tx/raw/urban.json'),Q,8,4)};
write(map,'site/data/map');for(const k in map)if(k!=='q')console.log(k,map[k].length,JSON.stringify(map[k]).length);
// countries
const C=J('node_modules/world-atlas/countries-50m.json'),M=J('tx/raw/ctry.json'),by=Object.fromEntries(M.map(m=>[m.ccn3,m]));
const area=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(a/2)};const out=[];
for(const f of t.feature(C,C.objects.countries).features){const m=by[f.id];if(!m)continue;const P=polys(f.geometry).map(p=>p[0]).sort((a,b)=>area(b)-area(a)),big=P[0];let xs=big.map(p=>p[0]),ys=big.map(p=>p[1]);let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 let lat=(y0+y1)/2,lon=(x0+x1)/2;if(m.cca2==='RU'){lat=62;lon=96}if(m.cca2==='AQ'){lat=-89;lon=0}const wd=(x1-x0)*Math.cos(lat*Math.PI/180),sz=Math.min(1.1e7,Math.max(wd,y1-y0,.02)*111000);
 out.push({n:m.name.common,o:m.name.official,c:m.cca2,cap:(m.capital||[])[0]||'',r:m.subregion||m.region,a:m.area,al:[...new Set([m.cca3,...(m.altSpellings||[]).filter(s=>s.length>3)])].slice(0,5),lat:+lat.toFixed(2),lon:+lon.toFixed(2),s:Math.round(sz),g:P.slice(0,60).map(r=>pack(r,100,3)).filter(r=>r.length>=8)})}
fs.writeFileSync('site/data/countries_raw.json',JSON.stringify(out));console.log('countries',out.length,fs.statSync('site/data/countries.json').size);
// places
const adm=Object.fromEntries(J('tx/pk/cities.json-1.1.67/package/admin1.json').map(a=>[a.code,a.name]));
const all=rq('all-the-cities').filter(x=>x.population>=5000&&!/PPLX|PPLH|PPLQ/.test(x.featureCode)).sort((a,b)=>b.population-a.population);
const an=[],ai={},rows=all.map(x=>{const a=adm[x.country+'.'+x.adminCode]||'';if(!(a in ai)){ai[a]=an.length;an.push(a)}return[x.name,x.country,ai[a],+x.loc.coordinates[1].toFixed(3),+x.loc.coordinates[0].toFixed(3),x.population]});
fs.writeFileSync('site/data/places.json',JSON.stringify({admin:an,rows}));console.log('places',rows.length,fs.statSync('site/data/places.json').size,rows.slice(0,6),rows.filter(r=>r[0]==='Sydney'||r[0]==='Tokyo'||r[0]==='New York City'));
