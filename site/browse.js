/* The box that lists every written page by subject. The build makes the lists (tools/subjects.mjs), and they load when the box is first opened.
   It works from the page itself, so it is there without 3D too. #browse-body in an address, or data-browse="body" on a button, opens it at that subject. */
const BROWSE=(()=>{
  const box=document.getElementById('browse'),into=document.getElementById('subjects'),safe=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
  let lists=null;
  const draw=()=>{into.innerHTML=lists.map(([part,groups])=>`<section><h3>${safe(part)}</h3>${groups.map(([id,name,pages])=>`<details data-g="${safe(id)}"><summary>${safe(name)} <span>${pages.length}</span></summary><ul>${pages.map(([i,n])=>`<li><a href="${safe(i)}">${safe(n)}</a></li>`).join('')}</ul></details>`).join('')}</section>`).join('')};
  const at=id=>{for(const d of into.querySelectorAll('details'))d.open=d.dataset.g===id;const d=into.querySelector('details[open]');box.scrollTop=0;if(d){box.scrollTop=d.getBoundingClientRect().top-box.getBoundingClientRect().top-20;d.querySelector('summary').focus({preventScroll:true})}};
  async function open(id=''){
    if(!box.open)box.showModal();
    if(!lists)try{const r=await fetch('data/subjects.json');if(!r.ok)throw Error(r.status);lists=await r.json();draw()}catch{lists=null;into.innerHTML='<p>The list didn’t load. Close this and open it again.</p>';return}
    at(id);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-browse],a[href^="#browse"]');if(!b)return;
    e.preventDefault();open(b.dataset.browse??b.getAttribute('href').slice(8));
  });
  box.addEventListener('click',e=>{
    if(e.target===box)return box.close();
    const a=e.target.closest('#subjects a');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const to=self.visit&&typeof BY!=='undefined'&&BY[a.getAttribute('href')];if(to&&!document.body.classList.contains('flat')){e.preventDefault();box.close();visit(to)}
  });
  const asked=/^#browse-?(.*)$/.exec(location.hash);if(asked)open(asked[1]);
  return{open};
})();
