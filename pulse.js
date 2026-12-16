const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const motion = document.querySelector('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width:740px)')
const {sin,cos,PI,exp} = Math
const tau=2*PI
let running=!reduced.matches, frame, last=0, t=0
let tilt=0, yaw=0, targetTilt=0, targetYaw=0
let cx,cy,r,rows,points=[]
const glyphs=Array.from('01{}[]<>/+=*#%&;:λπΣΔ∫∂∞φ√θαβΩ≠≈±×∇0123456789')
const fract=x=>x-Math.floor(x)
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const ratio=Math.min(devicePixelRatio,1.6)
  canvas.width=w*ratio;canvas.height=h*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  // The sphere is anchored to the viewport, independent of document height.
  cx=w*(mobile.matches?.5:.73)
  cy=mobile.matches?Math.min(h*.63,Math.max(378,w*.80)):Math.min(h*.45,Math.max(340,h*.39))
  r=mobile.matches?Math.min(w*.48,h*.30):Math.min(w*.259,h*.377)
  rows=Math.round(Math.min(65,r*.152+12))
  points=[]
  for(let j=1;j<rows;j++){
    const lat=PI*(j/rows-.5), ring=cos(lat)
    const count=Math.round(2*rows*ring)
    for(let i=0;i<count;i++){
      const angle=tau*(i+.46*(j%2))/count
      const id=points.length
      points.push({angle,ring,y:sin(lat),id,seed:fract(sin(id*473.3)*8549.4)})
    }
  }
  draw()
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  ctx.clearRect(0,0,w,h)
  if(!r)return
  ctx.save()
  // A sparse field of drifting points extends across the full background.
  ctx.fillStyle='#9ccffc'
  for(let i=1;i<=Math.min(560,w*h/4300);i++){
    const x=w*fract(i*.754877666)+6*sin(t*.16+i)
    const y=h*fract(i*.56984029)+4*cos(t*.19+i)
    const d=.6+fract(i*.4142)*1.1
    ctx.globalAlpha=.23+.15*sin(t*.62+i*11)
    ctx.fillRect(x,y,d,d)
  }
  ctx.globalAlpha=1
  ctx.translate(cx,cy)
  const halo=ctx.createRadialGradient(0,0,.1*r,0,0,1.20*r)
  for(const [at,color] of [[0,'#06101f'],[.74,'#071c36'],[.83,'#0b376485'],[.92,'#0a28512a'],[1,'#134ca000']])halo.addColorStop(at,color)
  ctx.fillStyle=halo;ctx.fillRect(-r*1.4,-r*1.4,r*2.8,r*2.8)
  function orbit(back){
    ctx.save()
    ctx.rotate(-.33+.045*sin(t*.58))
    const end=back?tau:PI
    ctx.beginPath()
    ctx.ellipse(0,0,1.33*r,.283*r,0,end-PI,end)
    ctx.lineWidth=.72
    ctx.strokeStyle=back?'#5f9aff47':'#92eaff7a'
    ctx.stroke()
    for(let j=0;j<2;j++){
      const a=(t*.38+.56+j*PI)%tau
      if((a>PI)!==back)continue
      ctx.beginPath()
      ctx.arc(1.33*r*cos(a),.283*r*sin(a),back?1.6:2.7,0,tau)
      ctx.shadowColor='#54faff';ctx.shadowBlur=9
      ctx.fillStyle='#bcffff'
      ctx.fill()
    }
    ctx.restore()
  }
  orbit(true)
  ctx.beginPath()
  ctx.arc(0,0,r,0,tau)
  ctx.fillStyle='#050e1bd9'
  ctx.fill()
  const incline=.34+tilt+.07*sin(.58*t)
  const ca=cos(incline),sa=sin(incline),rot=t*.21+yaw
  const size=Math.max(7.5,PI*r/rows*.81)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=size+'px Menlo,monospace'
  for(const dot of points){
    const angle=dot.angle+rot
    const x=dot.ring*sin(angle), z=dot.ring*cos(angle)
    const y=dot.y*ca-z*sa, depth=dot.y*sa+z*ca
    if(depth<-.12)continue
    const a=x*.925+y*.38,b=y*.925-x*.38
    const wave=b+.15*cos(4*a+t)-.16*sin(t*.9)
    const band=exp(-wave*wave*24)
    const phase=fract(t*.42+dot.seed*3+dot.id*.13)
    const lift=sin(phase*PI)**6*band
    const jump=lift*(.035+.31*dot.seed**4)
    const px=r*a*(1+jump),py=r*b*(1+jump)-r*jump*.27
    const bright=dot.seed*.62+.32*depth+.52*band+.13
    const alpha=(.14+.86*Math.max(0,depth)**.44)*bright
    ctx.globalAlpha=Math.min(1,alpha+lift*.6)
    ctx.fillStyle=lift>.36?'#ffffff':band>.47?'#87efff':b<-.23?'#b8d8fc':a<-.34?'#6edcff':'#589dff'
    const index=Math.floor(dot.seed*glyphs.length)+Math.floor(t*.42+dot.seed*3+dot.id*.13+.5)*13
    ctx.fillText(glyphs[index%glyphs.length],px,py)
  }
  ctx.globalAlpha=1
  orbit(false)
  ctx.restore()
}
function tick(now){
  if(now-last>=32){
    const dt=Math.min(now-last,64)*.001
    last=now;t+=dt
    yaw+=(targetYaw-yaw)*(1-exp(-4*dt))
    tilt+=(targetTilt-tilt)*(1-exp(-4*dt))
    draw()
  }
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  if(running&&!document.hidden)frame=requestAnimationFrame(tick)
  motion.textContent=running?'Ⅱ':'▶'
  motion.setAttribute('aria-label',running?'暂停字符球动画':'播放字符球动画')
}
const page=document.documentElement
page.onpointermove=e=>{
  const box=canvas.getBoundingClientRect()
  targetYaw=.32*Math.tanh((e.clientX-box.left-cx)/r)
  targetTilt=.24*Math.tanh((e.clientY-box.top-cy)/r)
}
page.onpointerleave=()=>{targetYaw=0;targetTilt=0}
motion.hidden=false
motion.onclick=()=>{running=!running;sync()}
reduced.onchange=()=>{running=!reduced.matches;sync()}
new ResizeObserver(resize).observe(canvas)
function onScroll(){document.body.classList.toggle('scrolled',window.scrollY>90)}
window.addEventListener('scroll',onScroll,{passive:true})
onScroll()
document.addEventListener('visibilitychange',sync)
sync()
