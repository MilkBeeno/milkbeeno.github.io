const tabs = [...document.querySelectorAll('.tabs a')]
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
  form.innerHTML=fields+`<div class="actions">${cost?'<button type="button" data-add>＋ 添加买入</button>':'<span>示例参数可修改</span>'}<button type="button" data-reset>重置</button></div><output></output><div class="hint">${hint}</div>`
  const result=form.querySelector('output')
  function calc(){
    const inputs=[...form.querySelectorAll('input')]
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
  const active=Math.max(0,tabs.findIndex(a=>a.hash===location.hash))
  tabs.forEach((a,i)=>{
    forms[i].hidden=i!==active
    if(i===active)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('hashchange',show)
show()
