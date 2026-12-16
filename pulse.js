const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const motion=document.querySelector('#motion')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const {sin,cos,exp,sqrt,PI}=Math
const tau=2*PI
let running=!reduced.matches, frame, last=0, time=0
let w,h,cx,cy,scale,ratio,seed,cloud,digits,stars
const mouse={x:-500,y:-500,power:0,active:false,dx:0,dy:0}
function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
}
function normal(){return random()+random()+random()+random()-2}
function surface(width,height){
  const el=document.createElement('canvas')
  el.width=width;el.height=height
  return el
}
// Pre-render each digit so thousands of moving glyphs share a small texture.
const atlas=surface(320,200)
const ink=atlas.getContext('2d')
ink.font='500 32px Menlo,monospace'
ink.textAlign='center';ink.textBaseline='middle'
;['#5a91fd','#8adfff','#b6adff','#d9f8ff','#ffffff'].forEach((color,row)=>{
  ink.fillStyle=color
  for(let n=0;n<10;n++)ink.fillText(n,16+n*32,21+row*40)
})
const tilt=-.43,ct=cos(tilt),st=sin(tilt)
// Logarithmic spiral arms seen at an angle, with a varying vertical thickness.
function spiral(){
  const arm=Math.floor(random()*4)
  const r=.008+random()**1.32*1.48
  const a=arm*PI/2+3.9*Math.log(1+r*3.9)+.21+normal()*(arm%2?.38:.14)
  const z=normal()*(.022+.04*r)
  const x=r*cos(a),y=r*sin(a)*.43+z
  return {x:x*ct-y*st,y:x*st+y*ct,z:r*sin(a)*.83-z,r,arm}
}
function makeCloud(){
  const c=surface(Math.ceil(w/2),Math.ceil(h/2)),g=c.getContext('2d')
  g.scale(.5,.5)
  g.globalCompositeOperation='lighter'
  function fog(x,y,r,color,alpha){
    const glow=g.createRadialGradient(x,y,0,x,y,r)
    glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
    g.globalAlpha=alpha;g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let i=0;i<1450;i++){
    const p=spiral()
    fog(cx+p.x*scale,cy+p.y*scale,scale*(.012+.095*random()),p.arm%2?'#4937ac':p.z>0?'#0078a5':'#2252b5',.039/(1+p.r))
  }
  g.translate(cx,cy);g.rotate(tilt);g.scale(1,.42)
  fog(0,0,scale*.32,'#0568a5',.46)
  fog(0,0,scale*.125,'#65deff',.52)
  fog(0,0,scale*.055,'#e0ffff',.72)
  return c
}
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  ratio=Math.min(devicePixelRatio,1.65,Math.max(1,sqrt(3300000/(w*h))))
  canvas.width=w*ratio;canvas.height=h*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const narrow=w<=740
  cx=w*(narrow?.55:.69)
  cy=narrow?Math.min(h*.55,389):Math.min(h*.42,Math.max(290,h*.295))
  scale=narrow?Math.max(w*.88,h*.43):Math.min(w*.55,h*.92)
  seed=371
  cloud=makeCloud()
  digits=[];stars=[]
  const count=Math.min(5500,Math.max(1400,w*h/280))
  for(let i=0;i<count;i++){
    const field=i<count*.34
    const p=spiral()
    const x=field?random()*(w+64)-32:cx+p.x*scale
    const y=field?random()*(h+64)-32:cy+p.y*scale
    if(x< -56||x>w+56||y< -56||y>h+56)continue
    const depth=Math.min(1,Math.max(0,.42+p.z*.45+normal()*.37))
    digits.push({x,y,depth,react:field?1:Math.min(1,.13+p.r*1.7)*(.42+.65*depth),size:(5.5+depth**2*13+random()*3)*(narrow?.81:1),
      phase:random()*tau,speed:.36+random()*.96,
      color:random()<.13?3:field?0:p.arm%2?2:1,
      alpha:(field?.25:.64/(1+p.r))*(.24+depth+random()*.5)})
  }
  digits.sort((a,b)=>a.depth-b.depth)
  for(let i=0;i<count*1.6;i++){
    const p=spiral()
    stars.push({x:cx+p.x*scale,y:cy+p.y*scale,phase:random()*tau,size:.35+random()**3*1.55})
  }
  draw()
}
function draw(){
  if(!cloud)return
  ctx.clearRect(0,0,w,h)
  ctx.globalAlpha=.7
  ctx.drawImage(cloud,0,0,w,h)
  ctx.fillStyle='#b6e9ff'
  for(const s of stars){
    const a=s.phase+time*.8
    ctx.globalAlpha=.33+.26*sin(a)
    ctx.fillRect(s.x+cos(a)*2,s.y+sin(a)*1.5,s.size,s.size)
  }
  const radius=Math.min(160,Math.max(96,w*.12))
  if(mouse.power>.01){
    const glow=ctx.createRadialGradient(mouse.x,mouse.y,0,mouse.x,mouse.y,radius)
    glow.addColorStop(0,'#23dfff48');glow.addColorStop(.5,'#257efa25');glow.addColorStop(1,'#007cff00')
    ctx.globalAlpha=mouse.power;ctx.fillStyle=glow;ctx.fillRect(mouse.x-radius,mouse.y-radius,2*radius,2*radius)
  }
  for(const d of digits){
    const z=d.depth,phase=d.phase+time*d.speed
    const cycle=phase%1, bounce=exp(-65*(cycle-.5)**2)
    const x=d.x+z*(sin(phase*.53)*11+mouse.dx*22)
    const y=d.y+z*(cos(phase*.7)*8+mouse.dy*18-bounce*6)
    const dist=((x-mouse.x)**2+(y-mouse.y)**2)/(radius*radius)
    const light=mouse.power*Math.max(0,1-dist)**2*d.react
    const size=d.size*(1+.18*bounce+.49*light)
    const n=(Math.floor(phase+.5)+Math.floor(d.phase*57))%10
    const color=light>.52?4:light>.16?1:d.color
    ctx.globalAlpha=Math.min(1,d.alpha*(.75+.4*bounce)+light*1.45)
    ctx.drawImage(atlas,n*32,color*40,32,40,x-size*.4,y-size*.5,size*.8,size)
  }
  ctx.globalAlpha=1
}
function tick(now){
  if(now-last>=31){
    const dt=Math.min(now-last,65)*.001
    last=now;time+=dt
    const k=1-exp(-dt*6)
    mouse.power+=((mouse.active?1:0)-mouse.power)*(1-exp(-dt*16))
    mouse.dx+=((mouse.active?mouse.x/w-.5:0)-mouse.dx)*k
    mouse.dy+=((mouse.active?mouse.y/h-.5:0)-mouse.dy)*k
    draw()
  }
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  if(running&&!document.hidden)frame=requestAnimationFrame(tick)
  motion.textContent=running?'Ⅱ':'▶'
  motion.setAttribute('aria-label',running?'暂停数字星云动画':'播放数字星云动画')
}
function clearPointer(){
  mouse.active=false
  if(!running){mouse.power=0;draw()}
}
window.addEventListener('pointermove',e=>{
  mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true
  if(!running){mouse.power=1;draw()}
})
document.documentElement.addEventListener('pointerleave',clearPointer)
window.addEventListener('blur',clearPointer)
window.addEventListener('pointercancel',clearPointer)
window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')clearPointer()})
window.addEventListener('DOMContentLoaded',()=>{
  for(const link of document.querySelectorAll('.entry')){
    link.onpointermove=e=>{
      const box=link.getBoundingClientRect()
      link.style.setProperty('--px',e.clientX-box.left+'px')
      link.style.setProperty('--py',e.clientY-box.top+'px')
    }
    link.onpointerleave=()=>{link.style.removeProperty('--px');link.style.removeProperty('--py')}
  }
})
motion.hidden=false
motion.onclick=()=>{running=!running;sync()}
reduced.onchange=()=>{running=!reduced.matches;sync()}
new ResizeObserver(resize).observe(canvas)
function onScroll(){document.body.classList.toggle('scrolled',window.scrollY>90)}
window.addEventListener('scroll',onScroll,{passive:true})
onScroll()
document.addEventListener('visibilitychange',sync)
sync()
