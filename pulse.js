const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const {sin,cos,exp,sqrt,PI}=Math
const tau=2*PI
let running=!reduced.matches, frame, last=0, time=0
let w,h,ratio,seed,cloud,digits,stars,resizeTimer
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
// Use text presentation for celestial symbols, even on emoji-enabled systems.
const groups=['0123456789','∫∑π√∞∆∂∇≈±∏λθΩαβγφ×÷≠∝∈','☉☽☿♀♁♂♃♄♅♆♇☌☍☄']
const symbols=groups.join('')
const offsets=groups.map((_,i)=>groups.slice(0,i).join('').length)
const atlas=surface(symbols.length*48,240)
const ink=atlas.getContext('2d')
ink.textAlign='center';ink.textBaseline='middle'
;['#729ecd','#98e0ff','#bbb7ff','#d9f8ff','#ffffff'].forEach((color,row)=>{
  ink.fillStyle=color
  Array.from(symbols).forEach((char,i)=>{
    ink.font=i<10?'32px Menlo,monospace':'32px "Apple Symbols","Cambria Math","DejaVu Sans",serif'
    ink.fillText(char+(i>=symbols.length-groups[2].length?'\uFE0E':''),24+i*48,25+row*48)
  })
})
// Layered value noise produces fine filaments and pockets of shadow.
const grid=new Float32Array(256*256)
seed=201
for(let i=0;i<grid.length;i++)grid[i]=random()-.5
function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
  const i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256
  const s=u*u*(3-2*u),t=v*v*(3-2*v)
  return (grid[k+i]*(1-s)+grid[k+j]*s)*(1-t)+(grid[l+i]*(1-s)+grid[l+j]*s)*t
}
function mist(x,y){
  let sum=0,amp=1
  for(let i=0;i<6;i++){
    sum+=amp*noise(x,y)
    const next=x*1.72-y*1.15
    y=x*1.15+y*1.72;x=next; amp*=.56
  }
  return sum
}
function spine(u){
  return .73-.68*u+.083*sin(u*7.5-1.7)+.035*cos(15*u)
}
function* makeCloud(layer){
  const c=surface(Math.min(960,Math.ceil(w*.6)),Math.min(680,Math.ceil(h*.6))),g=c.getContext('2d')
  const pixels=g.createImageData(c.width,c.height),data=pixels.data
  for(let j=0;j<c.height;j++){
    if(j%4===0)yield
    for(let i=0;i<c.width;i++){
      const u=i/c.width*1.4-.2,v=j/c.height*1.4-.2
      const x=u*5+layer*37,y=v*5+layer*13
      const warp=mist(x,y)
      const offset=v-spine(u)+.12*warp+(layer?.045:-.035)
      if(Math.abs(offset)>.45)continue
      const gas=mist(x*2+warp*2,y*2+warp*1.3)
      const dust=mist(x*4+gas*2,y*4+warp*4)
      const edge=offset+.059*gas
      const strength=exp(-edge*edge*(layer?105:42))*(.44+gas*.57+dust*.34)
      const rim=exp(-edge*edge*1300)*(.32+dust*.36)
      const n=(j*c.width+i)*4
      data[n]=layer?55:105
      data[n+1]=layer?184+gas*60:93+gas*55
      data[n+2]=255
      data[n+3]=Math.max(0,strength+rim)*(layer?108:96)
    }
  }
  g.putImageData(pixels,0,0)
  return c
}
// Each visit gets a stable mix of spin-only, orbit-only and combined motion.
const order=Array.from({length:10},(_,i)=>i)
for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
}
// Keep the three largest close-ups cached instead of uploading them every frame.
const spinIds=order.filter(id=>![0,4,7].includes(id)).slice(0,3)
const direction=()=>Math.random()<.5?-1:1
const firstSpin=direction()
const motions=order.map((rank,id)=>({
  spin:spinIds.includes(id)?(id===spinIds[0]?firstSpin:id===spinIds[1]?-firstSpin:direction())*tau/(22+Math.random()*20):0,
  orbit:rank>=3?direction()*tau/(16+Math.random()*22):0,
  phase:Math.random()*tau,
  inclination:.34+Math.random()*.52,
  angle:Math.random()*PI,
  radius:.009+Math.random()*.012
}))
// Cache spherical texture coordinates and illumination independently.
// Advancing longitude moves the surface while the terminator and rings stay fixed.
function* planetTexture(kind,base,sky){
  const r=[336,152,96,112,196,108,84,240,160,84][kind]
  const spinning=!!motions[kind].spin
  const extent=kind===0?5:3
  const image=surface(r*extent,r*extent),g=image.getContext('2d')
  g.translate(image.width/2,image.height/2)
  g.rotate(kind===0?-.32:.21)
  const halo=g.createRadialGradient(0,0,r*.9,0,0,r*1.48)
  halo.addColorStop(0,sky+'55');halo.addColorStop(.36,sky+'18');halo.addColorStop(1,sky+'00')
  g.fillStyle=halo;g.fillRect(-2*r,-2*r,4*r,4*r)
  function rings(front,g){
    if(kind!==0)return
    const light=g.createLinearGradient(-2*r,0,2*r,0)
    light.addColorStop(0,'#83caff');light.addColorStop(.36,'#eafaff')
    light.addColorStop(.69,'#617ac2');light.addColorStop(1,'#b4d8ff')
    g.strokeStyle=light
    g.save()
    g.scale(1,.225)
    for(let i=0;i<176;i++){
      const orbit=1.28+i*.005
      if(i>105&&i<114||i>155&&i<161)continue
      g.globalAlpha=(.44+.17*sin(i*4)+.12*sin(i*.61))*(i<50?i/55:i<106?1:.62)
      g.lineWidth=r*.009
      g.beginPath();g.arc(0,0,r*orbit,front?0:PI,front?PI:tau);g.stroke()
    }
    g.restore()
  }
  rings(false,g)
  const disk=surface(2*r,2*r),d=disk.getContext('2d')
  const pixels=d.createImageData(2*r,2*r)
  const width=kind===0?1024:4*r
  const height=width/2
  const map=new Float32Array(width*height)
  const uv=new Float32Array(4*r*r),light=new Float32Array(uv.length)
  const rim=new Float32Array(uv.length)
  const gas=kind===0||kind===4||kind===7
  for(let j=0;j<height;j++){
    if(j%4===0)yield
    const y=(j+.5)*2/height-1
    for(let i=0;i<width;i++){
      const longitude=tau*i/width
      const x=cos(longitude),z=sin(longitude)
      const clouds=mist(4*x+kind*8+z,5*y+2*z)
      const lat=y+.047*clouds+.018*sin(3*longitude+7*y)
      const delta=Math.atan2(sin(longitude-1),cos(longitude-1))
      const storm=exp(-9*delta**2-180*(y+.22)**2)
      map[j*width+i]=gas?
        1+.17*sin(lat*26)+.07*sin(lat*91)+.12*noise(x*3,lat*182)+.22*clouds-.35*storm:
        1+.57*clouds+.23*mist(19*x+4*z,19*y+z)
    }
  }
  for(let j=0;j<2*r;j++){
    if(j%4===0)yield
    const y=(j+.5)/r-1
    for(let i=0;i<2*r;i++){
      const x=(i+.5)/r-1,z2=1-x*x-y*y
      if(z2<=0)continue
      const z=sqrt(z2),sun=Math.max(0,-.72*x-.65*y+.19*z)
      const k=j*2*r+i
      const lat=.987*y-.16*z
      uv[k]=Math.min(height-1,Math.floor((lat+1)*height*.5))*width+
        (Math.atan2(x,.987*z+.16*y)/tau+.5)*width
      light[k]=sun**.68
      rim[k]=(1-z)**3*(.14+sun)
      pixels.data[k*4+3]=Math.min(255,z2*r*128)
    }
  }
  function render(t){
    const shift=wrap((motions[kind].phase+t*motions[kind].spin)/tau)*width
    const data=pixels.data
    for(let k=0;k<uv.length;k++){
      const p=k*4
      if(!data[p+3])continue
      const row=Math.floor(uv[k]/width)*width
      let u=uv[k]-row-shift
      if(u<0)u+=width
      const i=Math.floor(u)
      const a=map[row+i],b=map[row+(i+1===width?0:i+1)]
      const shade=.042+light[k]*(a+(b-a)*(u-i)),edge=rim[k]
      data[p]=3+base[0]*shade+155*edge
      data[p+1]=8+base[1]*shade+205*edge
      data[p+2]=21+base[2]*shade+255*edge
    }
    d.putImageData(pixels,0,0)
  }
  if(!spinning){
    render(0)
    g.drawImage(disk,-r,-r)
    rings(true,g)
  }
  return {image,extent,disk:spinning?disk:null,render:spinning?render:null}
}
const materials=[
  [0,[129,190,243],'#58baff'],
  [1,[245,148,107],'#ff9265'],
  [2,[147,161,236],'#858fff'],
  [3,[90,211,197],'#59e6e1'],
  [4,[239,193,134],'#f2af6d'],
  [5,[188,137,226],'#bb8bf5'],
  [6,[175,200,219],'#acc8ff'],
  [7,[77,128,230],'#5979ff'],
  [8,[113,190,208],'#a0d4ff'],
  [9,[234,170,145],'#ffad85']
]
const planets=[], nebula=[]
// Yield between scanline batches so navigation and paint never wait for the full scene.
function* prepareScene(){
  for(const i of [0,1]){
    nebula.push(yield* makeCloud(i))
    if(!running)draw()
  }
  for(const id of [0,1,4,7,2,3,5,6,8,9]){
    const body=yield* planetTexture(...materials[id])
    body.readyAt=time
    planets[id]=body
    if(!running)draw()
    yield
  }
}
function startScene(){
  const scene=prepareScene()
  const channel=new MessageChannel()
  function step(){
    const end=performance.now()+6
    do{
      if(scene.next().done){
        channel.port1.close()
        channel.port2.close()
        return
      }
    }while(performance.now()<end)
    channel.port2.postMessage(null)
  }
  channel.port1.onmessage=step
  step()
}
// Off-axis coordinates, physical radius and starting distance in camera space.
// Constant forward velocity gives close objects faster apparent motion.
const courses=[
  [0, .087,-.017,.036,.39],
  [1,-.035,-.103,.019,.51],
  [2,-.18, .057,.012,.43],
  [3, .152,.055,.016,.88],
  [4,-.135,-.106,.026,.357],
  [5, .113,-.115,.013,.89],
  [6,-.075,.021,.007,.84],
  [7, .063,.099,.029,.53],
  [8, .059,-.040,.019,.702],
  [9,-.127,.106,.009,.075]
]
function wrap(n){return n-Math.floor(n)}
const fade=n=>Math.min(1,Math.max(0,n))
function drawFlight(){
  const small=w<=740
  const horizon=small?Math.min(h*.45,334):Math.min(h*.38,360)
  const center=w*(small?.5:.55)
  const unit=Math.min(w*.81,h,1150)
  const sway=.004*sin(time*.42)+mouse.dx*.014
  const rise=.003*cos(time*.54)+mouse.dy*.012
  // Fine stars move along rays from the same vanishing point as the planets.
  ctx.save()
  ctx.strokeStyle='#c5edff'
  ctx.lineCap='round'
  for(let i=0;i<360;i++){
    const s=stars[i]
    const z=1-wrap(s.phase/tau+time*.072)
    if(z<.025)continue
    const dx=(s.x-w*.5)*.53,dy=(s.y-h*.5)*.56
    const x=center+dx/z,y=horizon+dy/z
    if(x<0||x>w||y<0||y>h)continue
    ctx.globalAlpha=fade((1-z)*5)*(.25+.65*(1-z))
    ctx.lineWidth=.45+.85*(1-z)
    const tail=.0025/(z*z)
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx*tail,y-dy*tail);ctx.stroke()
  }
  const bodies=courses.map(([id,x,y,size,start])=>{
    const z=1-wrap(1-start+time*.033)
    const m=motions[id]
    const opacity=fade((1-z)*8)*fade((z-.025)*20)
    if(!m.orbit)return {id,x,y,size,z,opacity}
    // Project a circular orbit tilted relative to the camera.
    const a=m.phase+time*m.orbit
    const u=m.radius*cos(a),v=m.radius*sin(a)*m.inclination
    const depth=m.radius*sin(a)*sqrt(1-m.inclination**2)
    return {id,size,opacity,x:x+u*cos(m.angle)-v*sin(m.angle),
      y:y+u*sin(m.angle)+v*cos(m.angle),z:z+depth}
  }).sort((a,b)=>b.z-a.z)
  for(const {id,x,y,size,z,opacity} of bodies){
    if(z<.025||!planets[id])continue
    const r=unit*size/z
    const px=center+w*(x+sway)/z
    const py=horizon+unit*(y+rise)/z
    const edge=id===0?2.23:1.5
    if(px+r*edge<0||px-r*edge>w||py+r*edge<0||py-r*edge>h)continue
    const body=planets[id],side=r*body.extent
    const entrance=running?fade((time-body.readyAt)/.26):1
    ctx.globalAlpha=opacity*(.98-.37*z)*entrance
    ctx.drawImage(body.image,px-side/2,py-side/2,side,side)
    if(body.render){
      body.render(time)
      ctx.save()
      ctx.translate(px,py)
      ctx.rotate(id===0?-.32:.21)
      ctx.drawImage(body.disk,-r,-r,2*r,2*r)
      ctx.restore()
    }
  }
  ctx.restore()
}
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  ratio=Math.min(devicePixelRatio,2,Math.max(1,sqrt(5600000/(w*h))))
  canvas.width=w*ratio;canvas.height=h*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  seed=371
  cloud=nebula
  digits=[];stars=[]
  const count=Math.min(3100,Math.max(620,w*h/780))
  for(let i=0;i<count;i++){
    const field=i<count*.63
    const x=random()*1.4-.2
    const y=field?random()*1.4-.2:spine(x)+normal()*.21
    const depth=random(),kind=random()
    const group=kind<.4?0:kind<.72?1:2
    digits.push({x:x*w,y:y*h,depth,group,react:.65+.5*depth,
      size:(11+depth**3*14+random()*3)*(w<740?.83:1),
      phase:random()*tau,speed:.24+random()*.65,
      color:group===2?3:group===1?2:1,
      alpha:(field?.38:.64)*(.35+depth*.83)})
  }
  digits.sort((a,b)=>a.depth-b.depth)
  for(let i=0;i<count*3;i++){
    const x=random()*1.4-.2
    const y=i<count?random()*1.4-.2:spine(x)+normal()*.23
    stars.push({x:x*w,y:y*h,phase:random()*tau,size:.48+random()**4*1.9})
  }
  draw()
}
let meteors=[], nextMeteor=2+Math.random()*2
function drawMeteor(){
  if(!running)return
  if(time>=nextMeteor){
    const roll=Math.random()
    const count=roll<.5?2:roll<.85?3:4
    const slope=.38+.4*Math.random()
    const offset=Math.floor(Math.random()*count)
    let start=time
    meteors=[]
    for(let i=0;i<count;i++){
      const lane=(offset+i)%count
      const x=.36+.62*(lane+.15+.7*Math.random())/count
      const near=(lane+Math.random())/count
      meteors.push({start,near,x,y:.02+.36*Math.random(),slope:slope+.14*(Math.random()-.5)})
      start+=.19+.29*Math.random()
    }
    nextMeteor=time+5+Math.random()*7
  }
  for(const meteor of meteors)drawTrail(meteor)
}
function drawTrail({start,near,x,y,slope}){
  const progress=(time-start)/(1.85-1.14*near)
  if(progress<=0||progress>=1)return
  const reach=Math.min(w*.43,h*.62)*(.58+.42*near)
  const length=reach*Math.min(progress,.22+.15*near)
  if(length<1)return
  const radius=.95+near*1.6
  ctx.save()
  ctx.translate(x*w-reach*progress,y*h+reach*progress*slope)
  ctx.rotate(-Math.atan(slope))
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=(.52+.48*near)*Math.min(1,progress*6,(1-progress)*3.2)
  const tail=ctx.createLinearGradient(0,0,length,0)
  tail.addColorStop(0,'#f6fcff')
  tail.addColorStop(.22,'#a5eaffce')
  tail.addColorStop(1,'#588aff00')
  ctx.shadowColor='#5acfff'
  ctx.shadowBlur=5+near*5
  ctx.fillStyle=tail
  ctx.beginPath()
  ctx.moveTo(0,-radius*.55)
  ctx.lineTo(length,0)
  ctx.lineTo(0,radius*.55)
  ctx.fill()
  ctx.fillStyle='#f4ffff'
  ctx.beginPath()
  ctx.arc(0,0,radius,0,tau)
  ctx.fill()
  ctx.restore()
}
function draw(){
  if(!cloud)return
  ctx.clearRect(0,0,w,h)
  const driftX=w*.085*sin(time*.15),driftY=h*.07*sin(time*.22)
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<cloud.length;i++){
    const dx=driftX*(.6+.7*i)+mouse.dx*18
    const dy=driftY*(.6+.7*i)+h*.03*sin(time*.33+i*3)+mouse.dy*16
    ctx.globalAlpha=.78+.15*cos(time*.34+i*3)
    ctx.drawImage(cloud[i],dx-w*.2,dy-h*.2,w*1.4,h*1.4)
  }
  ctx.globalCompositeOperation='source-over'
  ctx.fillStyle='#d7f4ff'
  for(const s of stars){
    const a=s.phase+time*.8
    const x=s.x+driftX*.72+cos(a)*2,y=s.y+driftY*.72+sin(a)*1.5
    if(x<0||x>w||y<0||y>h)continue
    ctx.globalAlpha=.43+.32*sin(a)
    ctx.fillRect(x,y,s.size,s.size)
    if(s.size>2.33&&s.phase<1.3){
      ctx.fillRect(x-4,y+.7,11,.8);ctx.fillRect(x+.7,y-5,.8,13)
    }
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
    const x=d.x+driftX*(.46+z*.68)+z*(sin(phase*.53)*11+mouse.dx*22)
    const y=d.y+driftY*(.46+z*.68)+z*(cos(phase*.7)*8+mouse.dy*18-bounce*6)
    if(x< -32||x>w+32||y< -32||y>h+32)continue
    const dist=((x-mouse.x)**2+(y-mouse.y)**2)/(radius*radius)
    const light=mouse.power*Math.max(0,1-dist)**2*d.react
    const size=d.size*(1+.18*bounce+.49*light)
    const n=(Math.floor(phase+.5)+Math.floor(d.phase*57))%groups[d.group].length+offsets[d.group]
    const color=light>.52?4:light>.16?1:d.color
    ctx.globalAlpha=Math.min(1,d.alpha*(.75+.4*bounce)+light*1.45)
    ctx.drawImage(atlas,n*48,color*48,48,48,x-size*.5,y-size*.5,size,size)
  }
  ctx.globalAlpha=1
  drawFlight()
  drawMeteor()
}
function tick(now){
  if(now-last>=14){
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
  last=performance.now()
  if(running&&!document.hidden)frame=requestAnimationFrame(tick)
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
reduced.onchange=()=>{running=!reduced.matches;sync()}
new ResizeObserver(()=>{
  clearTimeout(resizeTimer)
  if(w!==canvas.clientWidth||h!==canvas.clientHeight)resizeTimer=setTimeout(resize,120)
}).observe(canvas)
function onScroll(){document.body.classList.toggle('scrolled',window.scrollY>90)}
window.addEventListener('scroll',onScroll,{passive:true})
onScroll()
document.addEventListener('visibilitychange',sync)
requestAnimationFrame(()=>{
  resize()
  sync()
  setTimeout(startScene,0)
})
