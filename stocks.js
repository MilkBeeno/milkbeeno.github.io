(()=>{
  const $=s=>document.querySelector(s)
  const state={ranking:'amount',direction:'desc',limit:50,request:0}
  const labels={change:'涨跌幅',amount:'成交金额',cap:'总市值',speed:'涨速'}
  const valid=n=>typeof n==='number'&&Number.isFinite(n)
  const fixed=n=>valid(n)?n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—'
  const percent=n=>valid(n)?(n>0?'+':'')+n.toFixed(2)+'%':'—'
  const money=n=>!valid(n)?'—':n>=1e12?(n/1e12).toFixed(2)+'万亿':n>=1e8?(n/1e8).toFixed(2)+'亿':n>=1e4?(n/1e4).toFixed(2)+'万':fixed(n)
  const tone=n=>!valid(n)||n===0?'stock-flat':n>0?'stock-up':'stock-down'
  function cell(row,text,className){const td=document.createElement('div');td.textContent=text;if(className)td.className=className;row.append(td);return td}
  function render(rows){
    const fragment=document.createDocumentFragment()
    rows.forEach((stock,index)=>{
      const tr=document.createElement('div');tr.className='equity-row';tr.setAttribute('role','listitem')
      cell(tr,String(index+1).padStart(2,'0'))
      const name=cell(tr,'')
      const title=document.createElement('span');title.className='stock-name';title.textContent=stock.name
      const code=document.createElement('span');code.className='stock-code';code.textContent=stock.market+' '+stock.code
      name.append(title,code)
      cell(tr,fixed(stock.price),tone(stock.change));cell(tr,percent(stock.change),tone(stock.change))
      cell(tr,money(stock.amount));cell(tr,money(stock.cap));cell(tr,percent(stock.speed),tone(stock.speed))
      fragment.append(tr)
    })
    $('#stock-rows').replaceChildren(fragment)
    $('#stock-empty').hidden=rows.length>0
    $('#stock-empty').textContent='暂无可展示的榜单数据'
  }
  async function load(){
    const request=++state.request
    document.querySelectorAll('[data-field]').forEach(th=>{th.textContent=labels[th.dataset.field];th.removeAttribute('aria-label');if(th.dataset.field===state.ranking){const asc=state.direction==='asc';th.setAttribute('aria-label',labels[th.dataset.field]+(asc?'从小到大':'从大到小'));th.textContent+=asc?' ↑':' ↓'}})
    $('#stock-table-region').setAttribute('aria-busy','true')
    $('#stock-status').className='';$('#stock-status').textContent='正在获取最新榜单…'
    $('#stock-refresh').disabled=true
    render([]);$('#stock-empty').textContent='正在获取 A 股榜单…'
    try{
      const result=await window.stockSource.load({...state})
      if(request!==state.request)return
      render(result.rows)
      const formatTime=value=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
      if(result.snapshot){
        const stale=Date.now()-Date.parse(result.fetchedAt)>15*60*1000
        $('#stock-status').textContent=(stale?'较早行情快照':'真实行情快照')+' · 获取于 '+formatTime(result.fetchedAt)+'（北京时间） · 源未提供逐股行情时间'
        $('#stock-status').className=stale?'error':''
      }else{
        $('#stock-status').textContent=result.updatedAt?'数据时间：'+formatTime(result.updatedAt)+'（北京时间）':'数据源未提供行情时间'
      }
    }catch(error){
      if(request!==state.request)return
      console.warn('Stock feed:',error.message)
      $('#stock-status').className='error';$('#stock-status').textContent=error.code==='SOURCE_NOT_CONFIGURED'?'行情数据源待接入。':'行情暂时无法加载，请点击“刷新行情”重试。'
      $('#stock-empty').textContent=error.code==='SOURCE_NOT_CONFIGURED'?'暂无行情数据':'未能获取榜单数据'
    }finally{
      if(request===state.request){$('#stock-table-region').setAttribute('aria-busy','false');$('#stock-refresh').disabled=false}
    }
  }
  document.querySelectorAll('[data-field]').forEach(button=>button.addEventListener('click',()=>{const ranking=button.dataset.field;state.direction=ranking===state.ranking?(state.direction==='desc'?'asc':'desc'):'desc';state.ranking=ranking;load()}))
  $('#stock-refresh').addEventListener('click',load)
  load()
})()
