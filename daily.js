(()=>{
  const $=s=>document.querySelector(s)
  const button=(label,action)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=action
    return b
  }
  const forecast=$('#forecast'), cities=$('#cities'), input=$('#lookup input')
  const examples=[['北京',39.90,116.41],['上海',31.22,121.46],['广州',23.13,113.26],['深圳',22.54,114.06],['新加坡',1.29,103.85]]
  function choices(list){
    cities.replaceChildren(...list.map(city=>button(city[0],()=>weather(...city))))
  }
  choices(examples)
  let request
  async function fetchJSON(url,done){
    request?.abort()
    const current=request=new AbortController()
    const timer=setTimeout(()=>current.abort(),12000)
    forecast.textContent='查询中…'
    try{
      const res=await fetch(url,{signal:current.signal})
      if(!res.ok)throw Error()
      const data=await res.json()
      if(request===current)done(data)
    }catch{
      if(request===current)forecast.textContent='暂时无法获取数据，请检查网络后重试。'
    }finally{clearTimeout(timer)}
  }
  $('#lookup').onsubmit=e=>{
    e.preventDefault()
    const q=input.value.trim()
    if(!q)return
    fetchJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=zh&name='+encodeURIComponent(q),data=>{
      if(!data.results?.length){
        forecast.textContent='未找到城市，请尝试其他名称或拼音。'
        choices(examples)
        return
      }
      const results=data.results.map(c=>[[...new Set([c.name,c.admin2,c.admin1,c.country].filter(Boolean))].join(' · '),c.latitude,c.longitude])
      choices(results)
      weather(...results[0])
    })
  }
  function sky(code){
    if(code===0)return '晴'
    if(code<=3)return ['晴','晴间多云','多云','阴'][code]
    if(code<=48)return '雾'
    if(code<=55)return '毛毛雨'
    if([56,57,66,67].includes(code))return '冻雨'
    if(code<=65)return '雨'
    if(code<=77)return '雪'
    if(code<=82)return '阵雨'
    if(code<=86)return '阵雪'
    return '雷暴'
  }
  function weather(name,latitude,longitude){
    const params=new URLSearchParams({latitude,longitude,timezone:'auto',forecast_days:5,
      current:'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m',
      daily:'weather_code,temperature_2m_min,temperature_2m_max'})
    fetchJSON('https://api.open-meteo.com/v1/forecast?'+params,({current:c,daily:d})=>{
      forecast.replaceChildren()
      function line(tag,text){
        const el=document.createElement(tag)
        el.textContent=text
        forecast.append(el)
      }
      line('p',name+'　当地时间 '+c.time.slice(11))
      line('strong',c.temperature_2m+'°C　'+sky(c.weather_code))
      line('p','湿度 '+c.relative_humidity_2m+'%　风速 '+c.wind_speed_10m+' km/h')
      d.time.forEach((date,i)=>line('div',(i?date.slice(5):'今天')+'　'+sky(d.weather_code[i])+'　'+Math.round(d.temperature_2m_min[i])+'° / '+Math.round(d.temperature_2m_max[i])+'°'))
    })
  }

  const field=$('#date'),note=$('#note'),status=$('#status'),history=$('#history')
  const key='milkbeeno.memo.'
  const pad=n=>String(n).padStart(2,'0')
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
  const today=()=>iso(new Date())
  let selected=today(),month=new Date(),dirty=false
  function saved(date){
    try{return localStorage.getItem(key+date)||''}catch{return ''}
  }
  function calendar(){
    const year=month.getFullYear(),m=month.getMonth()
    $('.month h2').textContent=year+' 年 '+(m+1)+' 月'
    const grid=$('.days')
    grid.replaceChildren()
    for(const day of '一二三四五六日'){
      const label=document.createElement('span')
      label.textContent=day
      grid.append(label)
    }
    const start=(new Date(year,m,1).getDay()+6)%7
    for(let i=0;i<start;i++)grid.append(document.createElement('span'))
    for(let i=1;i<=new Date(year,m+1,0).getDate();i++){
      const date=iso(new Date(year,m,i))
      const b=button(i,()=>openNote(date))
      b.classList.toggle('has-note',!!saved(date))
      if(date===today())b.setAttribute('aria-current','date')
      b.setAttribute('aria-label',date+(saved(date)?' 已有备忘录':' 写备忘录'))
      grid.append(b)
    }
  }
  document.querySelectorAll('.month button').forEach((b,i)=>b.onclick=()=>{
    month=i===1?new Date():new Date(month.getFullYear(),month.getMonth()+i-1,1)
    calendar()
  })
  function openNote(date){
    if(!date||!/^\d{4}-\d\d-\d\d$/.test(date)||dirty&&!save()){
      field.value=selected
      return
    }
    selected=field.value=date
    note.value=saved(date)
    status.textContent=note.value?'已载入记录':''
    month=new Date(date+'T12:00:00')
    calendar()
    location.hash='memo'
  }
  function list(){
    history.replaceChildren()
    try{
      const dates=Object.keys(localStorage).filter(k=>k.startsWith(key)).sort().reverse()
      for(const k of dates){
        const date=k.slice(key.length)
        history.append(button(date+'　'+saved(date).slice(0,48),()=>openNote(date)))
      }
      if(!dates.length)history.textContent='还没有记录'
    }catch{status.textContent='浏览器不允许本地存储'}
  }
  function save(){
    try{
      const text=note.value.trim()
      if(text)localStorage.setItem(key+selected,note.value)
      else if(saved(selected)){
        if(!confirm('删除 '+selected+' 的备忘录？'))return false
        localStorage.removeItem(key+selected)
      }
      dirty=false
      status.textContent=text?'已保存到本机':'当前日期暂无记录'
      list()
      calendar()
      return true
    }catch{status.textContent='保存失败，请复制内容并检查浏览器存储设置。';return false}
  }
  note.oninput=()=>{dirty=true;status.textContent='尚未保存'}
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
  field.onchange=()=>openNote(field.value)
  $('#save').onclick=save
  field.value=selected
  note.value=saved(selected)
  calendar()
  list()
})()
