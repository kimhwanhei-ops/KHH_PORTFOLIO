/* KHH / Real-textured canvas wall fracture.
   Procedural irregular concrete shards + volumetric smoke + physics-driven debris.
   Discrete on-demand animation: no video, no heavy WebGL, no idle render loop.
*/
(()=>{
  const canvas=document.getElementById('impactCanvas');
  const hero=document.querySelector('.hero');
  const trigger=document.getElementById('replayImpact');
  if(!canvas||!hero||!trigger)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){trigger.hidden=true;return;}
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  const texture=new Image();texture.decoding='async';texture.src='assets/concrete-charcoal.webp';
  let w=0,h=0,dpr=1,raf=0,startedAt=0,shards=[],dust=[],clouds=[],cracks=[];
  const TAU=Math.PI*2;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function resize(){
    const r=hero.getBoundingClientRect();
    w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function build(){
    const mobile=w<780;
    const cx=w*(mobile?.76:.73),cy=h*(mobile?.43:.45);
    const outer=Math.min(w*.44,h*.55,mobile?240:380);
    const count=mobile?10:13;
    const rings=[0,.18,.44,.75,1];
    let points=[];
    // Shared edge vertices keep crack lines and textured fragments aligned.
    for(let r=0;r<rings.length;r++){
      const rad=outer*rings[r];const row=[];
      for(let s=0;s<count;s++){
        const a=(s/count)*TAU + (r>0?rnd(-.13,.13):0);
        const rr=r===0?rnd(3,12):rad*rnd(.78,1.22);
        row.push({x:cx+Math.cos(a)*rr,y:cy+Math.sin(a)*rr});
      }
      points.push(row);
    }
    shards=[];cracks=[];
    for(let r=0;r<rings.length-1;r++){
      for(let s=0;s<count;s++){
        const ns=(s+1)%count;
        const polygon=[points[r][s],points[r][ns],points[r+1][ns],points[r+1][s]];
        const center={x:polygon.reduce((a,p)=>a+p.x,0)/4,y:polygon.reduce((a,p)=>a+p.y,0)/4};
        const dx=center.x-cx,dy=center.y-cy;
        const len=Math.hypot(dx,dy)||1;
        const mass=r+1;
        shards.push({polygon,center,dx,dy,len,rot:rnd(-.4,.4),spin:rnd(-.004,.004),
          vx:dx/len*rnd(1.2,2.6)+rnd(-.45,.45),
          vy:dy/len*rnd(1.1,2.3)-rnd(.2,.9),
          launch:rnd(350,610)+r*24, lifetime:rnd(1500,2350), mass});
        if(r>0)cracks.push([points[r][s],points[r][ns]]);
        cracks.push([points[r][s],points[r+1][s]]);
      }
    }
    dust=[];clouds=[];
    const countDust=mobile?100:205;
    for(let i=0;i<countDust;i++){
      const a=rnd(0,TAU),v=rnd(.15,4.3);
      dust.push({x:cx+rnd(-24,24),y:cy+rnd(-24,24),vx:Math.cos(a)*v,vy:Math.sin(a)*v-rnd(.2,1.2),r:rnd(.5,3.8),a:rnd(.25,.75),life:rnd(900,2150),age:rnd(0,170)});
    }
    for(let i=0;i<(mobile?26:58);i++){
      const a=rnd(0,TAU),d=rnd(0,110);
      clouds.push({x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,vx:Math.cos(a)*rnd(.1,1.0),vy:rnd(-1.2,-.3),r:rnd(45,118),a:rnd(.09,.22),life:rnd(1200,2500),age:rnd(0,120)});
    }
    return {cx,cy,outer};
  }
  function poly(poly,ox=0,oy=0){
    ctx.beginPath();ctx.moveTo(poly[0].x+ox,poly[0].y+oy);
    for(let i=1;i<poly.length;i++)ctx.lineTo(poly[i].x+ox,poly[i].y+oy);
    ctx.closePath();
  }
  function render(time){
    const t=time-startedAt;
    ctx.clearRect(0,0,w,h);
    const done= t>2650;
    if(done){hero.classList.remove('is-impact');raf=0;return;}
    const explosion=clamp((t-360)/920,0,1);
    const smokeP=clamp((t-330)/1000,0,1);
    // Impact crater: granular shadow deepens below separating pieces.
    if(t>250){
      const o=crater;
      const g=ctx.createRadialGradient(o.cx,o.cy,4,o.cx,o.cy,o.outer*.80);
      const aa=(1-clamp((t-900)/1450,0,1))*.42;
      g.addColorStop(0,`rgba(3,4,4,${aa})`);g.addColorStop(.45,`rgba(10,10,10,${aa*.7})`);g.addColorStop(1,'rgba(10,10,10,0)');
      ctx.fillStyle=g;ctx.fillRect(o.cx-o.outer,o.cy-o.outer,o.outer*2,o.outer*2);
    }
    // Cracks extend along actual shared polygon boundaries rather than a single SVG squiggle.
    const crackAlpha=1-clamp((t-1000)/1300,0,1);
    for(let i=0;i<cracks.length;i++){
      const [a,b]=cracks[i];
      const advance=clamp((t-i*2.2)/500,0,1);
      if(advance<=0)continue;
      const x=a.x+(b.x-a.x)*advance,y=a.y+(b.y-a.y)*advance;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(x,y);
      ctx.lineWidth=i%5===0?1.8:1.0;
      ctx.strokeStyle=`rgba(1,2,3,${crackAlpha*.82})`;ctx.stroke();
      ctx.translate(0,-1);
      ctx.lineWidth=.75;ctx.strokeStyle=`rgba(224,223,214,${crackAlpha*.25})`;ctx.stroke();ctx.translate(0,1);
    }
    // Shards are clipped patches of the ACTUAL uploaded charcoal concrete, not solid-color polygons.
    // Their displacement, weight, rotation, shadow and rim light simulate a breaking surface.
    if(t>340){
      for(const s of shards){
        const local=Math.max(0,t-s.launch);
        const fade=1-clamp((local-540)/(s.lifetime-540),0,1);
        if(fade<=0)continue;
        const speed=local/16.67;
        const tx=s.vx*speed*.72,ty=s.vy*speed*.67+speed*speed*.024;
        const angle=s.spin*speed;
        ctx.save();ctx.globalAlpha=fade;
        ctx.translate(s.center.x+tx,s.center.y+ty);ctx.rotate(angle);ctx.translate(-s.center.x,-s.center.y);
        ctx.shadowBlur=clamp(local/18,0,24);ctx.shadowColor='rgba(0,0,0,.72)';
        poly(s.polygon);ctx.save();ctx.clip();
        if(texture.complete&&texture.naturalWidth>0){
          // One continuous photo maps across all fragments, preserving grain alignment.
          ctx.drawImage(texture,0,0,w,h);
        }else{ctx.fillStyle='#242628';ctx.fillRect(0,0,w,h)}
        const g=ctx.createLinearGradient(s.center.x-60,s.center.y-70,s.center.x+70,s.center.y+80);
        g.addColorStop(0,'rgba(255,255,255,.1)');g.addColorStop(.45,'rgba(0,0,0,.03)');g.addColorStop(1,'rgba(0,0,0,.36)');
        ctx.fillStyle=g;poly(s.polygon);ctx.fill();
        ctx.restore();ctx.shadowBlur=0;poly(s.polygon);ctx.lineWidth=1.25;
        ctx.strokeStyle='rgba(3,4,5,.74)';ctx.stroke();
        ctx.lineWidth=.65;ctx.strokeStyle='rgba(224,221,205,.40)';ctx.stroke();
        ctx.restore();
      }
    }
    if(t>250){
      for(const c of clouds){
        c.age+=(time-lastFrame||16);
        const fade=1-clamp(c.age/c.life,0,1);
        if(fade<=0)continue;
        const x=c.x+c.vx*(c.age/16),y=c.y+c.vy*(c.age/16);
        const r=c.r*(.72+c.age/c.life*.8);
        const grad=ctx.createRadialGradient(x,y,r*.05,x,y,r);
        const alpha=c.a*fade*smokeP;
        grad.addColorStop(0,`rgba(201,205,205,${alpha})`);
        grad.addColorStop(.5,`rgba(172,179,180,${alpha*.42})`);
        grad.addColorStop(1,'rgba(180,180,180,0)');
        ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
      for(const p of dust){
        p.age+=(time-lastFrame||16);
        const fade=1-clamp(p.age/p.life,0,1);
        if(fade<=0)continue;
        p.x+=p.vx*(time-lastFrame||16)/16;p.y+=p.vy*(time-lastFrame||16)/16;
        p.vy+=.008;
        ctx.fillStyle=`rgba(219,220,214,${p.a*fade})`;
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();
      }
    }
    lastFrame=time;
    raf=requestAnimationFrame(render);
  }
  let crater={cx:0,cy:0,outer:0};let lastFrame=0;
  function play(){
    if(raf){cancelAnimationFrame(raf);raf=0}
    resize();crater=build();lastFrame=performance.now();
    hero.classList.add('is-impact');
    startedAt=performance.now();raf=requestAnimationFrame(render);
  }
  trigger.addEventListener('click',play);
  let debounce=0;addEventListener('resize',()=>{clearTimeout(debounce);debounce=setTimeout(()=>{if(!raf)resize()},200)},{passive:true});
  let firstRunScheduled=false;
  function scheduleStart(delay){if(firstRunScheduled)return;firstRunScheduled=true;setTimeout(play,delay)}
  texture.onload=()=>scheduleStart(220);
  texture.onerror=()=>scheduleStart(400);
  if(texture.complete&&texture.naturalWidth) scheduleStart(220);
})();
