const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const motion = document.querySelector('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width:740px)')
let running = !reduced.matches, visible = true, frame, last = 0, t = 0
let pointer = null, cursor = .56
const {sin,cos,exp,PI} = Math
const bell = x => exp(-x*x)
const sparks = Array.from({length:168},(_,i)=>({
  u:(i*.618034)%1, speed:.1+.14*(i%7)/7, seed:(i*.314159)%1,
  dir:i%2?1:-1, radius:.5+i%3*.45
}))

function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const small=mobile.matches
  const start=small?0:w*.45, span=w-start
  const mid=h*(small?.736:.525), amp=h*(small?.149:.314)
  ctx.clearRect(0,0,w,h)
  ctx.save()
  ctx.translate(start,mid)
  const x=u=>u*span
  const beat=.5+.5*cos(t*2.42)
  const shift=.055*sin(t*.85)
  function pulse(u){
    return .064+(.60+.35*beat**4)*bell((u-.52-shift)/.157)
      +(.25+.22*(1-beat))*bell((u-.81+shift)/.099)
      +(.16+.22*beat)*bell((u-.245+shift)/.095)
  }
  function value(u,delay=0){
    return sin(30*u-t-delay)*pulse(u)
  }
  function stroke(path,color,width){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke(path)
  }
  function line(x1,y1,x2,y2,color,width=1){
    const p=new Path2D()
    p.moveTo(x1,y1);p.lineTo(x2,y2)
    stroke(p,color,width)
  }
  const colors=ctx.createLinearGradient(0,0,span,0)
  for(const [at,color] of [[0,'#2468ff'],[.34,'#06caff'],[.52,'#55ffed'],[.71,'#429cff'],[.9,'#9665ff'],[1,'#5d77ff']])colors.addColorStop(at,color)
  ctx.globalCompositeOperation='lighter'
  line(0,0,span,0,'#5ddaff40')
  const count=Math.floor(span/5)
  for(let i=0;i<=count;i++){
    const u=i/count, height=amp*pulse(u)*(.32+.55*Math.abs(cos(47*u+t*1.7))+.12*sin(157*u+t))
    ctx.globalAlpha=.14+.09*sin(137*u-t)
    line(x(u),-height,x(u),height,colors,2)
    ctx.globalAlpha=.52
    if(i%4===0)line(x(u),-3,x(u),3,colors)
  }
  for(let j=18;j>=0;j--){
    const path=new Path2D()
    for(let i=0;i<=300;i++){
      const u=i/300
      const y=-amp*value(u,j*.114)*(1-j*.027)
      path.lineTo(x(u),y)
    }
    if(!j){
      for(const [width,opacity] of [[22,.035],[12,.075],[6,.17],[2.6,.85],[1,.86]]){
        ctx.globalAlpha=opacity
        stroke(path,width===1?'#e4ffff':colors,width)
      }
    }else{
      ctx.globalAlpha=.10+.28*(1-j/18)**3
      stroke(path,colors,.85)
    }
  }
  for(const s of sparks){
    const age=(s.seed+t*s.speed)%1
    const u=s.u+.025*sin(age*5+s.u*54)
    const y=-amp*(value(u,age*2)+s.dir*age*(.14+pulse(u)))
    ctx.globalAlpha=(1-age)*.88
    ctx.fillStyle=colors
    ctx.fillRect(x(u),y,s.radius,s.radius)
  }
  ctx.globalAlpha=1
  const cx=x(cursor),v=value(cursor),cy=-amp*v
  ctx.setLineDash([3,5])
  line(cx,-amp*1.08,cx,amp*1.08,'#9feeff66')
  ctx.setLineDash([])
  for(const [r,col] of [[15,'#31bfff22'],[9,'#3affff55'],[4,'white']]){
    ctx.beginPath();ctx.arc(cx,cy,r,0,PI*2);ctx.fillStyle=col;ctx.fill()
  }
  ctx.globalCompositeOperation='source-over'
  ctx.font=(small?'10':span<500?'11':'13')+'px Menlo,monospace'
  ctx.textBaseline='middle'
  const code=[['const ','#cb98fe'],['f ','#70f8ff'],['= ','#92adce'],['(x, t) ','#e2eeff'],['=> ','#c996ff'],['sin','#5ce2fe'],['(x - t) ','#d9ecff'],['* ','#c996ff'],['pulse','#5ce2fe'],['(x, t)','#d9ecff']]
  const length=code.reduce((n,[str])=>n+ctx.measureText(str).width,0)
  let left=(span-length)/2+(small?0:span*.045)
  const top=small?-amp*1.40:-h*.393
  for(const [str,color] of code){
    ctx.fillStyle=color
    ctx.fillText(str,left,top)
    left+=ctx.measureText(str).width
  }
  ctx.fillStyle='#8feffd'
  ctx.fillText('f('+ (30*cursor).toFixed(2)+', '+t.toFixed(2)+') = '+v.toFixed(3),small?18:span*.27,small?h-mid-23:h*.366)
  ctx.restore()
}
function tick(now){
  if(now-last>=30){
    const dt=Math.min(now-last,65)*.001
    last=now
    t+=dt*2.15
    cursor+=((pointer??(.56+.23*sin(t*.66)))-cursor)*(1-exp(-dt*10))
    draw()
  }
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  if(running&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
  motion.textContent=running?'Ⅱ':'▶'
  motion.setAttribute('aria-label',running?'暂停函数动画':'播放函数动画')
}
const hero=canvas.parentElement
hero.onpointermove=e=>{
  const rect=canvas.getBoundingClientRect()
  const start=mobile.matches?0:.45
  const u=((e.clientX-rect.left)/rect.width-start)/(1-start)
  pointer=u>=0&&u<=1?u:null
  if(!running&&pointer!==null){cursor=pointer;draw()}
}
hero.onpointerleave=()=>pointer=null
motion.hidden=false
motion.onclick=()=>{running=!running;sync()}
reduced.onchange=()=>{running=!reduced.matches;sync()}
new ResizeObserver(()=>{
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=canvas.clientWidth*ratio
  canvas.height=canvas.clientHeight*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  draw()
}).observe(canvas)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas)
document.addEventListener('visibilitychange',sync)
sync()
