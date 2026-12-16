const links = [...document.querySelectorAll('.tabs a')]
const tabs = links.slice(3)
const panels = document.querySelector('#panels')
const money = (n,d=2) => '¥'+n.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})
function field(name,value,min=0,max=1e12,step='any'){
  return `<label>${name}<input required type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
}
function purchase(price='',qty='',fee=0){
  return `<div class="purchase">${field('买入单价',price)}${field('买入数量',qty,0.00000001)}${field('手续费',fee)}<button type="button" data-remove>删除</button></div>`
}
function build(key){
  const form=document.createElement('form')
  const cost=key==='cost', monthly=key==='monthly'
  const fields=cost ? '<div class="list">'+purchase(10,100,5)+purchase(12,200,5)+'</div>' :
    `<div class="fields">${field(monthly?'每月投入':'初始本金',monthly?1000:10000)}${field('年收益率（%）',5,-100,100)}${field('投资年数',10,1,100,1)}</div>`
  const hint=cost?'按买入数量加权，含手续费。仅适用于买入，未计卖出、分红及拆股。':
    (monthly?'每月末投入，月收益率按有效年收益率折算。':'一次投入，每年复利一次。')+'假设年收益率固定，不计税费，结果仅供试算。'
  form.innerHTML='<p class="hint">人民币计价，仅在本地计算。</p>'+fields+`<div class="actions">${cost?'<button type="button" data-add>＋ 添加买入</button>':'<span>示例参数可修改</span>'}<button type="button" data-reset>重置</button></div><output></output><div class="hint">${hint}</div>`
  const result=form.querySelector('output')
  function calc(){
    const inputs=[...form.querySelectorAll('input[type=number]')]
    form.querySelector('.graph')?.remove()
    const bad=inputs.find(i=>!i.validity.valid)
    if(bad){
      result.textContent=bad.parentNode.textContent+'：'+bad.validationMessage
      return
    }
    const values=inputs.map(i=>i.valueAsNumber)
    if(cost){
      let total=0, units=0
      for(let i=0;i<values.length;i+=3){
        total+=values[i]*values[i+1]+values[i+2]
        units+=values[i+1]
      }
      result.innerHTML=`每单位持仓成本<strong>${money(total/units,4)}</strong>总数量 ${units.toLocaleString('zh-CN',{maximumFractionDigits:8})}<br>总成本 ${money(total)}`
      if(total)result.after(costChart(values,total))
    }else{
      const [amount,rate,years]=values
      const principal=monthly?amount*12*years:amount
      let balance=amount*(1+rate/100)**years
      if(monthly){
        const factor=(1+rate/100)**(1/12)
        balance=0
        for(let m=0;m<years*12;m++) balance=balance*factor+amount
      }
      result.innerHTML=`${years} 年后预计金额<strong>${money(balance)}</strong>累计投入 ${money(principal)}<br>预计盈亏 ${money(balance-principal)}`
      result.after(growthChart(amount,rate,years,monthly))
    }
  }
  form.onsubmit=e=>e.preventDefault()
  form.oninput=calc
  form.onclick=e=>{
    const btn=e.target
    if(btn.tagName!=='BUTTON')return
    if(btn.hasAttribute('data-reset')){
      if(cost) form.querySelector('.list').innerHTML=purchase(10,100,5)+purchase(12,200,5)
      form.reset()
    }
    if(btn.hasAttribute('data-add')){
      form.querySelector('.list').insertAdjacentHTML('beforeend',purchase())
      form.querySelector('.purchase:last-child input').focus()
    }
    if(btn.hasAttribute('data-remove'))btn.parentNode.remove()
    const buttons=form.querySelectorAll('[data-remove]')
    buttons.forEach(b=>b.hidden=buttons.length===1)
    calc()
  }
  panels.append(form)
  calc()
  return form
}
const forms=tabs.map(a=>build(a.hash.slice(1)))
function show(){
  const active=Math.max(0,links.findIndex(a=>a.hash===location.hash))
  links.forEach((a,i)=>{
    panels.children[i].hidden=i!==active
    if(i===active)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('hashchange',show)
show()

function growthChart(amount,rate,years,monthly){
  const series=[]
  let value=monthly?0:amount
  const factor=(1+rate/100)**(monthly?1/12:1)
  for(let y=0;y<=years;y++){
    if(y){
      if(monthly)for(let m=0;m<12;m++)value=value*factor+amount
      else value*=factor
    }
    series.push([monthly?amount*12*y:amount,value])
  }
  const ceiling=Math.max(1,...series.flat())
  const x=i=>i*600/years
  const points=col=>series.map((pair,i)=>x(i)+','+(150-140*pair[col]/ceiling)).join(' ')
  const graph=document.createElement('div')
  graph.className='graph'
  graph.innerHTML=`<div class="legend"><span>预计金额</span><span>累计投入</span></div>
    <svg viewBox="0 0 600 155" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="fill${monthly}" x2="0" y2="1"><stop stop-color="#38dcef" stop-opacity=".32"/><stop offset="1" stop-color="#38dcef" stop-opacity=".01"/></linearGradient></defs>
    <path d="M0 10H600M0 45H600M0 80H600M0 115H600M0 150H600" stroke="#214053"/>
    <polygon points="0,150 ${points(1)} 600,150" fill="url(#fill${monthly})"/>
    <polyline points="${points(1)}" stroke="#5be8f6" stroke-width="2.5"/>
    <polyline points="${points(0)}" stroke="#a5acf9" stroke-width="2" stroke-dasharray="6 5"/>
    <line y1="0" y2="155" stroke="#a1dff7" stroke-dasharray="3 4"/></svg>
    <input aria-label="查看各年预计金额" type="range" min="0" max="${years}" value="${years}">
    <div class="scale"><span>起始</span><span>第 ${years} 年</span></div><div class="readout"></div>`
  const slider=graph.querySelector('input')
  function update(){
    const year=Number(slider.value)
    const [principal,balance]=series[year]
    const line=graph.querySelector('line')
    line.setAttribute('x1',x(year))
    line.setAttribute('x2',x(year))
    const info='第 '+year+' 年 · 预计金额 '+money(balance)+' · 累计投入 '+money(principal)
    graph.querySelector('.readout').textContent=info
    slider.setAttribute('aria-valuetext',info)
  }
  slider.oninput=e=>{e.stopPropagation();update()}
  const svg=graph.querySelector('svg')
  svg.onclick=e=>{
    const box=svg.getBoundingClientRect()
    slider.value=Math.round(years*(e.clientX-box.left)/box.width)
    update()
  }
  update()
  return graph
}
function costChart(values,total){
  const chart=document.createElement('div')
  chart.className='graph'
  chart.textContent='每笔买入占总成本比例'
  for(let i=0;i<values.length;i+=3){
    const share=total?100*(values[i]*values[i+1]+values[i+2])/total:0
    chart.insertAdjacentHTML('beforeend',`<div class="bar">第 ${1+i/3} 笔 <div><div style="width:${share}%"></div></div>${share.toFixed(1)}%</div>`)
  }
  return chart
}
