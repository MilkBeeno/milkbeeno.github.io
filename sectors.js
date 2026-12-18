(function(){
  const metrics={today:'mainNet',five:'net5',twenty:'net20'}
  const periods={today:'今日',five:'5 日',twenty:'20 日'}
  const categories={subindustry:'细分行业',concept:'概念板块'}
  const valid=value=>typeof value==='number'&&Number.isFinite(value)
  function money(value,signed=false){
    if(!valid(value))return '—'
    const amount=Math.abs(value)
    const formatted=amount>=1e12?(amount/1e12).toFixed(2)+'万亿':amount>=1e8?(amount/1e8).toFixed(2)+'亿':amount>=1e4?(amount/1e4).toFixed(2)+'万':amount.toFixed(2)
    return (value<0?'−':signed&&value>0?'+':'')+formatted
  }
  const percent=value=>valid(value)?(value>0?'+':'')+value.toFixed(2)+'%':'—'
  const tone=value=>!valid(value)||value===0?'stock-flat':value>0?'stock-up':'stock-down'
  function validate(dataset){
    if(!dataset||!Array.isArray(dataset.rows)||dataset.rows.length!==dataset.total||dataset.total<1||!Number.isFinite(Date.parse(dataset.fetchedAt)))throw new Error('Invalid sector snapshot')
    const codes=new Set()
    for(const row of dataset.rows){
      if(!/^pt[a-zA-Z0-9]+$/.test(row.code)||codes.has(row.code)||typeof row.name!=='string'||!valid(row.mainNet)||['change','turnover','mainIn','mainOut','net5','net20','upCount','memberCount'].some(key=>row[key]!==null&&!valid(row[key])))throw new Error('Invalid sector record')
      if(valid(row.mainIn)&&row.mainIn<0||valid(row.mainOut)&&row.mainOut<0)throw new Error('Invalid gross flow')
      if(valid(row.mainIn)&&valid(row.mainOut)&&Math.abs(row.mainIn-row.mainOut-row.mainNet)>500)throw new Error('Inconsistent net flow')
      codes.add(row.code)
    }
    return dataset
  }
  function select(rows,{query='',period='today',direction='in',limit='all'}={}){
    const key=metrics[period]
    if(!key)throw new Error('Invalid period')
    const text=query.trim().toLocaleLowerCase()
    const filtered=rows.filter(row=>!text||(row.name+' '+row.code).toLocaleLowerCase().includes(text))
    const sorted=filtered.slice().sort((a,b)=>{
      if(!valid(a[key]))return valid(b[key])?1:a.code.localeCompare(b.code)
      if(!valid(b[key]))return -1
      return (direction==='out'?a[key]-b[key]:b[key]-a[key])||a.code.localeCompare(b.code)
    })
    const known=filtered.filter(row=>valid(row[key]))
    return {matched:filtered.length,all:sorted,visible:limit==='all'?sorted:sorted.slice(0,Number(limit)),inCount:known.filter(row=>row[key]>0).length,outCount:known.filter(row=>row[key]<0).length,missing:filtered.length-known.length,mostIn:known.filter(row=>row[key]>0).sort((a,b)=>b[key]-a[key])[0],mostOut:known.filter(row=>row[key]<0).sort((a,b)=>a[key]-b[key])[0]}
  }
  // Pure data selection is shared with tests; the browser only renders validated data.
  if(typeof module==='object'&&module.exports){module.exports={select,validate,money};return}
  const $=selector=>document.querySelector(selector)
  const state={category:'subindustry',period:'today',direction:'in',limit:'all',query:'',selected:null}
  let snapshot=null,request=0
  function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node}
  function valueCard(label,value,caption,className){const card=el('div',undefined,'sector-stat');card.append(el('span',label),el('strong',value,className),el('small',caption));return card}
  function detail(row){
    const panel=$('#sector-detail');panel.hidden=!row;panel.replaceChildren()
    if(!row)return
    const heading=el('div',undefined,'sector-detail-heading')
    const title=el('div');title.append(el('span',categories[state.category],'stock-eyebrow'),el('h3',row.name))
    const close=el('button','收起详情 ×');close.type='button';close.addEventListener('click',()=>{state.selected=null;render()})
    heading.append(title,close);panel.append(heading)
    const cards=el('div',undefined,'sector-detail-cards')
    cards.append(valueCard('今日主力流入',money(row.mainIn),'主力流入金额','stock-up'),valueCard('今日主力流出',money(row.mainOut),'主力流出金额','stock-down'),valueCard('今日主力净流入',money(row.mainNet,true),'流入减流出',tone(row.mainNet)),valueCard('近 5 日主力净流入',money(row.net5,true),'数据源累计净额',tone(row.net5)),valueCard('近 20 日主力净流入',money(row.net20,true),'数据源累计净额',tone(row.net20)))
    panel.append(cards)
    if(valid(row.mainIn)&&valid(row.mainOut)&&row.mainIn+row.mainOut>0){
      const label=el('p','今日主力资金流入 / 流出金额构成','stock-note')
      const bar=el('div',undefined,'sector-flow-bar');bar.setAttribute('aria-label','主力流入 '+money(row.mainIn)+'，主力流出 '+money(row.mainOut))
      const inflow=el('span',undefined,'sector-in-bar');inflow.style.width=(row.mainIn/(row.mainIn+row.mainOut)*100)+'%';bar.append(inflow)
      panel.append(label,bar)
    }
    const stats=el('div',undefined,'sector-extra')
    stats.append(el('span','板块涨跌：'+percent(row.change),tone(row.change)),el('span','今日成交额：'+money(row.turnover)),el('span','上涨 / 成分股：'+(row.upCount===null?'—':row.upCount)+' / '+(row.memberCount===null?'—':row.memberCount)))
    if(row.leader)stats.append(el('span','领涨股：'+row.leader.name+' '+percent(row.leader.change)))
    if(valid(row.turnover)&&row.turnover>0)stats.append(el('span','主力净额 / 成交额：'+(row.mainNet/row.turnover*100).toFixed(2)+'%'))
    panel.append(stats,el('p','订单分档：当前数据源未提供超大单、大单、中单及小单金额；不作拆算。','stock-note'))
  }
  function render(){
    if(!snapshot)return
    const dataset=snapshot.datasets[state.category],key=metrics[state.period]
    const result=select(dataset.rows,state)
    document.querySelectorAll('[data-sector-category]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sectorCategory===state.category)))
    document.querySelectorAll('[data-sector-field]').forEach(th=>{const period=th.dataset.sectorField;th.textContent=periods[period]+'主力净流入';th.removeAttribute('aria-label');if(period===state.period){th.setAttribute('aria-label',periods[period]+'主力净流入'+(state.direction==='out'?'从小到大':'从大到小'));th.textContent+=state.direction==='out'?' ↑':' ↓'}})
    const fragment=document.createDocumentFragment()
    result.visible.forEach((row,index)=>{
      const tr=el('div',undefined,'sector-row');tr.setAttribute('role','listitem')
      const cell=(text,className)=>{const td=el('div',text,className);tr.append(td);return td}
      cell(String(index+1).padStart(2,'0'))
      const name=cell(''),button=el('button',row.name,'sector-board-button');button.type='button';button.dataset.sectorCode=row.code;button.setAttribute('aria-controls','sector-detail');button.setAttribute('aria-expanded',String(state.selected===row.code));button.addEventListener('click',()=>{state.selected=state.selected===row.code?null:row.code;render();if(state.selected){const panel=$('#sector-detail');panel.focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}})
      name.append(button)
      cell(percent(row.change),tone(row.change));cell(money(row.mainIn),'stock-up');cell(money(row.mainOut),'stock-down')
      for(const metric of ['mainNet','net5','net20'])cell(money(row[metric],true),tone(row[metric])+(metric===key?' sector-sorted':''))
      const leader=cell(row.leader?.name||'—');if(row.leader)leader.append(el('span',percent(row.leader.change),'stock-code '+tone(row.leader.change)))
      fragment.append(tr)
    })
    $('#sector-rows').replaceChildren(fragment)
    $('#sector-empty').hidden=result.visible.length>0;$('#sector-empty').textContent='当前条件下暂无板块，请调整搜索条件。'
    const stale=Date.now()-Date.parse(dataset.fetchedAt)>900000
    $('#sector-status').className='sector-status'+(stale?' error':'')
    $('#sector-status').textContent=(stale?'较早真实快照':'真实资金流快照')+' · 获取于 '+new Date(dataset.fetchedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+'（北京时间） · 源未提供逐板块行情时间'
    detail(dataset.rows.find(row=>row.code===state.selected))
  }
  async function load(){
    const id=++request
    $('#sector-refresh').disabled=true;$('#sector-table-region').setAttribute('aria-busy','true')
    $('#sector-status').textContent='正在更新板块资金流…'
    try{
      const response=await fetch('data/sectors.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
      if(!response.ok)throw new Error('HTTP '+response.status)
      const data=await response.json()
      if(data.version!==1)throw new Error('Invalid snapshot version')
      for(const category of Object.keys(categories))validate(data.datasets?.[category])
      if(id!==request)return
      snapshot=data;render()
    }catch(error){
      if(id!==request)return
      console.warn('Sector flow:',error.message)
      if(snapshot){render();$('#sector-status').textContent+=' · 本次刷新失败，保留以上快照'}
      else{$('#sector-status').textContent='板块资金流暂时无法加载，请点击刷新资金流重试。';$('#sector-empty').textContent='未能获取板块资金流数据'}
      $('#sector-status').className='sector-status error'
    }finally{if(id===request){$('#sector-refresh').disabled=false;$('#sector-table-region').setAttribute('aria-busy','false')}}
  }
  document.querySelectorAll('[data-sector-category]').forEach(button=>button.addEventListener('click',()=>{state.category=button.dataset.sectorCategory;state.selected=null;render()}))
  document.querySelectorAll('[data-sector-field]').forEach(button=>button.addEventListener('click',()=>{const period=button.dataset.sectorField;state.direction=period===state.period?(state.direction==='in'?'out':'in'):'in';state.period=period;state.selected=null;render()}))
  $('#sector-search').addEventListener('input',event=>{state.query=event.target.value;state.selected=null;render()})
  $('#sector-refresh').addEventListener('click',load)
  load()
})()
