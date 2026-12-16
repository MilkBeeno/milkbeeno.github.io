const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const motion=document.querySelector('#motion')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let running=!reduced.matches, visible=true, frame, phase=0, last=0
const gauss=x=>Math.exp(-x*x)
function draw(){
  const w=canvas.width,h=canvas.height
  ctx.clearRect(0,0,w,h)
  const narrow=w/h<1.6
  const base=narrow?.55:0, scale=1-base
  const n=170, rows=75
  const xvals=Array.from({length:n+1},(_,i)=>i/n)
  const heights=xvals.map(x=>0)
  for(let j=0;j<rows;j++){
    const z=j/(rows-1),line=new Path2D()
    const drift=.034*Math.sin(phase+z*5)
    const crest=.71+drift-.20*z
    for(let i=0;i<=n;i++){
      const x=xvals[i],u=narrow?.38+x*.64:x
      const wave=.56*gauss((u-crest)/.119)+.32*gauss((u-.98+.14*z-drift)/.115)+.18*gauss((u-.44+.12*z)/.10)
      const ripple=.044*Math.sin(24*u+z*7+phase)+.022*Math.cos(48*u-6*z+phase)+.013*Math.sin(73*u+z*8+phase)
      const y=h*(base+scale*(.76+.38*z-(wave+ripple)*(.99-.48*z)+.08*Math.sin(9*u-z*8)))
      heights[i]=y
      line.lineTo(x*w,y)
    }
    ctx.lineWidth=Math.max(.65,w/1450)
    const alpha=.26+.62*Math.pow(.5+.5*Math.cos(z*15-phase),4)
    ctx.strokeStyle='rgba('+Math.round(35+45*(1-z))+','+Math.round(235-110*z)+',255,'+alpha+')'
    ctx.stroke(line)
    if(j%3===0){
      ctx.fillStyle='#aafaff'
      for(let i=0;i<n;i+=3)ctx.fillRect(w*xvals[i],heights[i],w/900,w/900)
    }
  }
}
function tick(t){
  if(t-last>48){phase+=Math.min(t-last,90)*.00034;last=t;draw()}
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  if(running&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
  motion.textContent=running?'Ⅱ':'▶'
  motion.setAttribute('aria-label',running?'暂停山脊动画':'播放山脊动画')
}
motion.hidden=false
motion.onclick=()=>{running=!running;sync()}
new ResizeObserver(()=>{
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=canvas.clientWidth*ratio
  canvas.height=canvas.clientHeight*ratio
  draw()
}).observe(canvas)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(canvas)
document.addEventListener('visibilitychange',sync)
sync()
