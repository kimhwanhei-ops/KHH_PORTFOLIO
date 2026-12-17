document.documentElement.classList.add('js-ready');
const $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
const $=(s,p=document)=>p.querySelector(s);
const navToggle=$('.nav-toggle');
const header=$('.site-header');
if(navToggle){navToggle.addEventListener('click',()=>{const open=header.classList.toggle('is-open');navToggle.setAttribute('aria-expanded', open);});$$('.site-nav a').forEach(a=>a.addEventListener('click',()=>{header.classList.remove('is-open');navToggle.setAttribute('aria-expanded','false')}))}

// reveal
const io=new IntersectionObserver((entries)=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}})},{threshold:.16});$$('.reveal').forEach(el=>io.observe(el));

// demo states
const states={hover:{label:'HOVER',text:'마우스를 올리면 강약이 생기고, 정보가 선명하게 드러납니다.'},scroll:{label:'SCROLL',text:'스크롤 흐름에 맞춰 요소가 순차적으로 등장하며 리듬을 만듭니다.'},modal:{label:'MODAL',text:'정보를 겹쳐 보여주는 상태 전환으로 집중도를 높일 수 있습니다.'}};
const demoPreview=$('#demoPreview'), demoLabel=$('#demoLabel'), demoText=$('#demoText'), demoAction=$('#demoAction');
$$('.demo-controls button').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.demo;$$('.demo-controls button').forEach(b=>b.classList.toggle('is-active', b===btn));demoPreview.dataset.state=key;demoLabel.textContent=states[key].label;demoText.textContent=states[key].text;if(key==='modal'){openDemoModal()}}));
const demoModal=$('#demoModal');
function openDemoModal(){demoModal.hidden=false;document.body.style.overflow='hidden'}
function closeDemoModal(){demoModal.hidden=true;document.body.style.overflow=''}
$('#closeDemoModal').addEventListener('click',closeDemoModal);$('#modalConfirm').addEventListener('click',closeDemoModal);demoModal.addEventListener('click',e=>{if(e.target===demoModal)closeDemoModal()});demoAction.addEventListener('click',()=>{if(demoPreview.dataset.state==='modal')openDemoModal(); else {demoPreview.classList.remove('demo-clicked');void demoPreview.offsetWidth;demoPreview.classList.add('demo-clicked');setTimeout(()=>demoPreview.classList.remove('demo-clicked'),850)}});


// Refined ambient microdust: DPR bounded, throttled in background tabs, reduced-motion safe.
(function ambientDust() {
  const canvas = document.getElementById('ambientDust');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d', { alpha:true });
  if (!ctx) return;
  let w=0,h=0,dpr=1,parts=[],raf=0,last=0;
  let mx=0,my=0;
  window.addEventListener('pointermove', (e)=>{mx=e.clientX;my=e.clientY;},{passive:true});
  function resize() {
    dpr=Math.min(devicePixelRatio || 1, 1.75);
    w=window.innerWidth;h=window.innerHeight;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(w<700?34:72,Math.round(w*h/19000));
    parts=Array.from({length:count},()=>({x:Math.random()*w,y:Math.random()*h,r:.3+Math.random()*1.8,vx:(Math.random()-.5)*.12,vy:-.055-Math.random()*.11,a:.06+Math.random()*.14,seed:Math.random()*99}));
  }
  function frame(ts) {
    if(document.hidden){raf=0;return}
    const dt=Math.min(40,(ts-last)||16);last=ts;
    ctx.clearRect(0,0,w,h);
    for(const p of parts){
      p.x+=p.vx*(dt/16);p.y+=p.vy*(dt/16);
      if(p.x<0)p.x=w; if(p.x>w)p.x=0;
      if(p.y<-10){p.y=h+10;p.x=Math.random()*w}
      const dist=Math.hypot(p.x-mx,p.y-my);
      const a=p.a*(dist<160 ? 1.35 : 1);
      ctx.fillStyle=`rgba(228,225,216,${a})`;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
    }
    raf=requestAnimationFrame(frame);
  }
  addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}});
  resize();raf=requestAnimationFrame(frame);
})();

// Header/nav, accessible dialog and inline live preview scales.
(function fineInteractions(){
  const progress=document.getElementById('scrollProgress');
  const header=document.querySelector('.site-header');
  let pending=false;
  function updateScroll(){
    const doc=document.documentElement;
    const max=Math.max(1,doc.scrollHeight-innerHeight);
    progress.style.width=Math.min(100,scrollY/max*100).toFixed(2)+'%';
    header.classList.toggle('scrolled',scrollY>45);
    pending=false;
  }
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(updateScroll)}},{passive:true});
  updateScroll();
  const links=Array.from(document.querySelectorAll('.site-nav a'));
  const sections=links.map(l=>document.querySelector(l.getAttribute('href'))).filter(Boolean);
  const active=new IntersectionObserver(es=>{
    for (const e of es){
      if(e.isIntersecting){links.forEach(l=>l.classList.toggle('is-current',l.getAttribute('href')==='#'+e.target.id))}
    }
  },{rootMargin:'-22% 0px -68% 0px'});
  sections.forEach(s=>active.observe(s));
  const live=document.querySelector('.work-live-frame');
  if(live){
    const update=()=>live.style.setProperty('--preview-scale',(live.getBoundingClientRect().width/1440).toFixed(4));
    new ResizeObserver(update).observe(live);update();
    const frame=live.querySelector('iframe[data-src]');
    if(frame){
      const loadFrame=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){
        frame.src=frame.dataset.src;loadFrame.disconnect();
      }},{rootMargin:'60px',threshold:.15});
      loadFrame.observe(live);
    }
  }
  const dialog=document.getElementById('demoModal');
  if(dialog){
    const closer=dialog.querySelector('#closeDemoModal');
    document.addEventListener('keydown',e=>{
      if(dialog.hidden)return;
      if(e.key==='Escape') closer.click();
      if(e.key==='Tab'){
        const controls=Array.from(dialog.querySelectorAll('button:not([disabled]),a[href]'));
        const first=controls[0],last=controls[controls.length-1];
        if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}
        else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
      }
    });
    new MutationObserver(()=>{if(!dialog.hidden)requestAnimationFrame(()=>closer.focus())}).observe(dialog,{attributes:true,attributeFilter:['hidden']});
  }
})();


// v1.4: Floating scroll-to-top control; don't intercept other page actions.
(function setupBackToTop(){
  const control=document.getElementById('backToTop');
  if(!control)return;
  let queued=false;
  const threshold=420;
  function update(){
    const visible=window.scrollY>threshold;
    control.classList.toggle('is-visible',visible);
    control.tabIndex=visible?0:-1;
    control.setAttribute('aria-hidden',visible?'false':'true');
    queued=false;
  }
  window.addEventListener('scroll',()=>{
    if(!queued){queued=true;requestAnimationFrame(update);}
  },{passive:true});
  control.addEventListener('click',()=>{
    window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
  update();
})();

// The launch link opens the external game rather than toggling the details.
document.querySelectorAll('.sp-item summary a.sp-launch').forEach(link=>{
  link.addEventListener('click',e=>e.stopPropagation());
  link.addEventListener('keydown',e=>e.stopPropagation());
});
