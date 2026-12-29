/* Inside the cell. data/cell/*.json use the same format as data/body. Every page here sits at its real place inside the one it belongs to (`within`), so moving between them is one long zoom:
   as you close in on something, a sharper copy fades in over it, then everything around it fades away. */
const CELL={
  chain(e){const c=[];while(e){c.unshift(e);const h=e.home&&BY[e.home];e=e.within?BY[e.within]:h&&h.micro?h:0}return c},
  /* Is this inside the body? Besides the cells there are pages with a model of their own and a `home`, such as the coronavirus in the lungs,
     and the carbon atom, which is part of the DNA. The other elements stay beside the reader */
  within(e){return!!e&&(e.micro?this.top(e).parent!=='earth':!!e.home||atomic(e)&&(shown||6)===6)},
  path(e){return e.micro||e.home?this.chain(e):[...this.chain(BY.dna),BY[elId(6)]]},
  top(e){return this.path(e)[0]},
  /* the human cell is in the woman, and so is everything in it. The rest of the body's pages are in the man */
  hers(e){return this.within(e)&&this.top(e).id==='cell'},
  /* what the buttons on the cell page pick out */
  /* [strength, glass]: glass parts only show their edges and never hide what is behind them */
  LOOK:{nucleus:[1,0],mito:[1,0],golgi:[1,0],sacs:[.55,1],threads:[.3,1],er:[.6,1],membrane:[.8,1]},
  look(e,k){const n=k.slice(5),p=e.pick,y=this.LOOK[n];if(e.ctl==='plant')return PLANT.look(e,k);if(e.id!=='cell')return[1,0];if(!p||n==='membrane')return y;return k===p?[1,0]:[n==='nucleus'?.4:.07,1]},
  draw(e,rel,s,a){const p=rel(e),d=e.size*s;if(d<.004||p.length()>14+d)return 0;if(!e.layers){put(MODEL(e),p,d,a,0,e.q);return 1}
    let any=0;const l=e.layers.map(k=>[k,this.look(e,k)]).sort((x,y)=>x[1][1]-y[1][1]);for(const[k,[o,glass]]of l){const P=BODY.need(k);if(!P.G)continue;P.U.g.value=glass;P.m.depthWrite=!glass;P.U.ax.value.set(0,e.cuty?1:0,e.cuty?0:1);any+=BODY.put(k,p,d,a*o,e.q,e.cut?e.cut[0]-(e.s0??e.cut[2])*e.cut[1]:9)}return any},
  scene(rel,s){const A=new Map(),from=fl&&fl.from!==cur?fl.from:null;for(const x of[cur,from]){if(!x||!x.micro&&!this.within(x))continue;const c=this.path(x),y=from&&(x===cur?from:cur);/* on the way in to something that isn't a cell part, its own chain says when to fade */if(y&&!y.micro&&this.within(y)&&this.path(y).includes(x))continue;let hold=0;for(let i=c.length-1;i>=0;i--){const e=c[i],ch=c[i+1],pa=c[i-1];/* drawn with everything else */if(!e.micro)continue;let a=1;if(ch){const g=cl(e.L-ch.L,.25,.9);a*=ss(L,ch.L+.06*g,ch.L+.5*g);if(hold)a=1}
          const loaded=!e.layers||e.layers.every(k=>BODY.need(k).G);if(pa){const g=cl(pa.L-e.L,.25,.9);a*=1-ss(L,e.L+.42*g,e.L+.92*g)}else if(fl&&(!cur.micro||!from.micro))a*=1-ss(L,e.L+.45,e.L+.95);hold=!loaded;/* the same page has gone from its model to a scene, or back */if(from&&cur.stops&&from.id===cur.id&&!(from.micro&&cur.micro))a*=x===cur?ss(fl.e,.55,.95):1-ss(fl.e,.05,.45);A.set(e,Math.max(A.get(e)||0,a))}}
    let n=0;for(const[e,a]of[...A].sort((x,y)=>y[0].size-x[0].size)){if(a<.015)continue;if(n)R.clearDepth();n+=this.draw(e,rel,s,a)}
    /* fetch the next ones down while you look at this one */
    if(!fl&&cur.micro)for(const e of ENT)if(e.within===cur.id&&e.layers)e.layers.forEach(k=>BODY.need(k))},
  marks(rel,s,scr,pin,lab){if(L>cur.L+.5)return;const p0=rel(cur),d=cur.size*s,cut=cur.cut?cur.cut[0]-(cur.s0??cur.cut[2])*cur.cut[1]:9;for(const k of cur.layers||[]){const P=BODY.P[k];if(!P||!P.G||cur.ctl==='plant'&&cur.pick&&!cur.pick[1].includes(k.slice(6)))continue;for(const[n,x,y,z,page]of P.l){if((cur.cuty?y:z)>cut+.03||page&&BY[page]&&BY[page].within===cur.id)continue;const p=v3(x,y,z).multiplyScalar(d).applyQuaternion(cur.q).add(p0);pin(p,3,page?'#ffd84a':'#fff');lab(n,p,14,page?2e5:9e4,BY[page]||0,page?'#ffe48a':'#fff')}}
    for(const e of ENT)if((e.within===cur.id||e.home===cur.id||cur.id==='dna'&&!cur.idea&&e.id==='carbon-atom'&&(shown||6)===6)&&(!cur.pick||e.show===cur.pick)){const p=rel(e);pin(p,4,'#ffd84a');lab(e.name,p,15,3e5,e,'#ffe48a')}}};
D.speck=()=>{};
CTL.cell={still:1,views:()=>[['Everything',''],['Nucleus','nucleus'],['Mitochondria','mito'],['ER','er'],['Golgi','golgi'],['Microtubules','threads'],['Transport sacs','sacs']],view(v){cur.pick=v[1]&&'cell/'+v[1];dirty=true}};
CTL.open={range:()=>[0,1,.005],get:()=>cur.s0??cur.cut[2],set(u){cur.s0=u;return[u<.02?'Whole':'Sliced '+Math.round(u*100)+'%',cur.slicetext||'']},rate:()=>.2,views:()=>[]};
