(()=>{
  const $=s=>document.querySelector(s)
  const button=(label,action)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=action
    return b
  }
  const page=document.body.dataset.page
  // Older cached tool pages have no data-page or time element.
  if(!page){
    const key=location.hash.slice(1)
    const target=['weather','calendar','memo'].includes(key)?key:'tools'
    location.replace(target+'.html?v=desk3')
    return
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

  function localWeather(output){
    if(!navigator.geolocation){
      output.textContent='当前环境不支持定位'
      return
    }
    output.textContent='正在定位…'
    navigator.geolocation.getCurrentPosition(async ({coords})=>{
      output.textContent='正在获取天气…'
      const locationParams=new URLSearchParams({
        latitude:coords.latitude.toFixed(2),longitude:coords.longitude.toFixed(2)
      })
      const controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),8000)
      async function read(url){
        const response=await fetch(url,{signal:controller.signal})
        if(!response.ok)throw new Error('HTTP '+response.status)
        return response.json()
      }
      const city=read('https://api.bigdatacloud.net/data/reverse-geocode-client?'+locationParams+'&localityLanguage=zh')
        .then(place=>place.city||place.locality||place.principalSubdivision||'本地')
        .catch(()=>'本地')
      try{
        const {current}=await read('https://api.open-meteo.com/v1/forecast?'+locationParams+'&current=temperature_2m,weather_code')
        const {temperature_2m:temp,weather_code:code}=current
        if(!Number.isFinite(temp)||!Number.isInteger(code))throw new Error('Missing weather')
        const conditions=sky(code)+' '+Math.round(temp)+'°C'
        output.textContent='本地 · '+conditions
        output.textContent=await city+' · '+conditions
      }catch{
        controller.abort()
        output.textContent='暂时无法获取天气'
      }finally{
        clearTimeout(timeout)
      }
    },error=>{
      output.textContent=error.code===1?'允许定位后可查看天气':'定位失败，暂无法显示天气'
    },{maximumAge:300000,timeout:10000})
  }
  const output=$('#local-weather')
  if(output)localWeather(output)
  if(page==='home')return
  $('time').textContent=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})
  if(page==='tools'){
    function redirect(){
      const hash=location.hash.slice(1)
      if(['weather','calendar','memo'].includes(hash))location.replace(hash+'.html?v=desk3')
    }
    window.addEventListener('hashchange',redirect)
    redirect()
    return
  }
  if(page==='weather'){
    const forecast=$('#forecast'), cities=$('#cities'), input=$('#lookup input')
    const examples=[['北京',39.90,116.41],['上海',31.22,121.46],['广州',23.13,113.26],['深圳',22.54,114.06],['新加坡',1.29,103.85]]
    function choices(list){
      cities.replaceChildren(...list.map(city=>button(city[0],()=>weather(...city))))
    }
    const message=$('#message')
    function expand(){choices(examples);cities.hidden=false}
    input.onfocus=expand
    input.onclick=()=>{if(cities.hidden)expand()}
    input.oninput=()=>cities.hidden=true
    input.onkeydown=e=>{if(e.key==='Escape')cities.hidden=true}
    document.addEventListener('click',e=>{if(!e.target.closest('.search'))cities.hidden=true})
    let request
    async function fetchJSON(url,done){
      request?.abort()
      const current=request=new AbortController()
      const timer=setTimeout(()=>current.abort(),12000)
      message.textContent='查询中…'
      try{
        const res=await fetch(url,{signal:current.signal})
        if(!res.ok)throw Error()
        const data=await res.json()
        if(request===current){message.textContent='';done(data)}
      }catch{
        if(request===current)message.textContent='暂时无法获取数据，请检查网络后重试。'
      }finally{clearTimeout(timer)}
    }
    $('#lookup').onsubmit=e=>{
      e.preventDefault()
      $('.more')?.remove()
      const q=input.value.trim()
      if(!q)return
      fetchJSON('https://geocoding-api.open-meteo.com/v1/search?count=6&language=zh&name='+encodeURIComponent(q),data=>{
        if(!data.results?.length){
          message.textContent='未找到城市，请尝试其他名称或拼音。'
          choices(examples)
          return
        }
        const results=data.results.map(c=>[[...new Set([c.name,c.admin2,c.admin1,c.country].filter(Boolean))].join(' · '),c.latitude,c.longitude])
        if(results.length===1||results[0][0].split(' · ')[0]===q){
          weather(...results[0])
          if(results.length>1){
            choices(results)
            const more=button('其他同名城市',()=>cities.hidden=false)
            more.className='more'
            $('.search').append(more)
          }
        }else{
          choices(results)
          cities.hidden=false
          message.textContent='请选择城市'
        }
      })
    }
    function weatherIcon(code,daylight=true){
      if(!daylight&&code<2)return '<path fill="#cbdcff" stroke="none" d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>'
      const sunny='<circle cx="12" cy="12" r="5" fill="#ffcd77" stroke="#ffcd77"/><path stroke="#ffcd77" d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
      const cloud='<path fill="#8faad4" stroke="#c4dafa" d="M6 16a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7Z"/>'
      const extra=code>=95?'M13 14l-3 5h4l-3 4':code>48?'M7 19l-1 2m6-2-1 2m6-2-1 2':code>3?'M5 20h14':''
      return code<2?sunny:(code===2&&daylight?'<circle cx="16" cy="6" r="5" fill="#ffcd77" stroke="none"/>':'')+cloud+(extra?'<path d="'+extra+'"/>':'')
    }
    function drawHours(hourly,time){
      const panel=$('#hourly'),chart=$('.hour-chart')
      panel.hidden=true
      const hours=hourly?.time?.slice(0,24)
      const temps=hourly?.temperature_2m?.slice(0,24)
      const now=hours?.indexOf(time.slice(0,13)+':00')
      if(hours?.length!==24||temps?.length!==24||!temps.every(Number.isFinite)||now<0)return
      const low=Math.min(...temps),high=Math.max(...temps)
      const points=temps.map((t,i)=>({
        x:i*36+18,y:72-(t-(high+low)/2)*52/Math.max(4,high-low)
      }))
      let line='M18 '+points[0].y
      for(let i=1;i<24;i++){
        const {x,y}=points[i]
        line+=' C'+(x-18)+' '+points[i-1].y+' '+(x-18)+' '+y+' '+x+' '+y
      }
      const split=points[now].x/864
      chart.innerHTML=`<svg class="curve" viewBox="0 0 864 120" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="trend"><stop offset="${split}" stop-color="#929aa7"/><stop offset="${split}" stop-color="#79e5ef"/></linearGradient>
          <linearGradient id="fade" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
          <mask id="under"><rect width="864" height="120" fill="url(#fade)" stroke="none"/></mask>
        </defs>
        <path d="${line} V120 H18 Z" fill="url(#trend)" mask="url(#under)" opacity=".34" stroke="none"/>
        <path d="${line}" stroke="url(#trend)" stroke-width="2.5"/>
      </svg>`
      points.forEach(({y},i)=>{
        const code=hourly.weather_code?.[i],hour=hours[i].slice(11,13)
        const cell=document.createElement('div')
        cell.className='hour'+(i<now?' past':i===now?' now':'')
        cell.style.setProperty('--y',y+'px')
        cell.title=hour+':00 · '+temps[i]+'°C'+(Number.isInteger(code)?' · '+sky(code):'')
        cell.setAttribute('aria-label',cell.title)
        cell.innerHTML='<b>'+Math.round(temps[i])+'°</b><i></i><svg viewBox="0 0 24 24">'+
          (Number.isInteger(code)?weatherIcon(code,hourly.is_day?.[i]!==0):'')+'</svg><span>'+
          (i===now?'现在':hour+'时')+'</span>'
        chart.append(cell)
      })
      panel.hidden=false
      const viewport=chart.parentElement
      viewport.scrollLeft=chart.clientWidth*split-viewport.clientWidth*.4
    }
    let refresh
    function weather(name,latitude,longitude,automatic=false){
      if(!automatic){
        cities.hidden=true
        $('.more')?.remove()
        input.value=''
      }
      const params=new URLSearchParams({latitude,longitude,timezone:'auto',forecast_days:5,
        current:'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m',
        hourly:'temperature_2m,weather_code,is_day',
        daily:'weather_code,temperature_2m_min,temperature_2m_max'})
      fetchJSON('https://api.open-meteo.com/v1/forecast?'+params,({current:c,daily:d,hourly,utc_offset_seconds=0})=>{
        forecast.replaceChildren()
        try{localStorage.setItem('milkbeeno.city',JSON.stringify([name,latitude,longitude]))}catch{}
        $('#city').textContent=name.split(' · ')[0]
        $('#city').title=name
        forecast.innerHTML='<div class="reading"><div class="temp"></div><div><b></b><small></small></div></div><div class="stats"><span><svg viewBox="0 0 24 24"><path d="M12 2Q5 11 5 15a7 7 0 1 0 14 0Q19 11 12 2Z"/></svg></span><span><svg viewBox="0 0 24 24"><path d="M3 8H12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3"/></svg></span></div>'
        $('.temp').textContent=c.temperature_2m+'°'
        $('.reading b').textContent=sky(c.weather_code)
        $('.reading small').textContent='当地时间 '+c.time.slice(11)+' · °C'
        $('.stats span').append('湿度 '+c.relative_humidity_2m+'%')
        $('.stats span:last-child').append('风速 '+c.wind_speed_10m+' km/h')
        drawHours(hourly,c.time)
        clearTimeout(refresh)
        // Align the next update with the selected city's hour, including fractional time zones.
        const localTime=Date.now()+utc_offset_seconds*1000
        function update(){
          if(document.hidden||input.matches(':focus')||!cities.hidden||message.textContent==='查询中…'){
            refresh=setTimeout(update,30000)
            return
          }
          weather(name,latitude,longitude,true)
        }
        refresh=setTimeout(update,3600000-localTime%3600000+1000)
        $('#outlook').replaceChildren()
        d.time.forEach((date,i)=>{
          const day=document.createElement('div')
          day.className='day'
          const code=d.weather_code[i]
          const icon=weatherIcon(code)
          day.innerHTML='<b></b><span><svg viewBox="0 0 24 24">'+icon+'</svg></span><div></div>'
          day.querySelector('b').textContent=i?date.slice(5).replace('-','/'):'今天'
          day.querySelector('span').append(sky(code))
          const min=document.createElement('i')
          min.textContent=Math.round(d.temperature_2m_min[i])+'°'
          day.querySelector('div').append(Math.round(d.temperature_2m_max[i])+'°',min)
          $('#outlook').append(day)
        })
      })
    }
    let initial=examples[3]
    try{
      const city=JSON.parse(localStorage.getItem('milkbeeno.city'))
      if(Array.isArray(city)&&typeof city[0]==='string'&&city.slice(1).every(Number.isFinite))initial=city
    }catch{}
    weather(...initial)
    return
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
  if(page==='calendar'){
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
        const b=button(i,()=>location.href='memo.html?v=desk3&date='+date)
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
    window.addEventListener('pageshow',calendar)
    calendar()
    return
  }
  function openNote(date){
    if(!date||!/^\d{4}-\d\d-\d\d$/.test(date)||dirty&&!save()){
      field.value=selected
      return
    }
    selected=field.value=date
    note.value=saved(date)
    status.textContent=note.value?'已载入记录':''
    window.history.replaceState(null,'','?v=desk3&date='+date)
    $('textarea').focus()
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
      return true
    }catch{status.textContent='保存失败，请复制内容并检查浏览器存储设置。';return false}
  }
  note.oninput=()=>{dirty=true;status.textContent='尚未保存'}
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
  field.onchange=()=>openNote(field.value)
  $('#save').onclick=save
  const query=new URLSearchParams(location.search).get('date')
  if(query&&/^\d{4}-\d{2}-\d{2}$/.test(query)&&iso(new Date(query+'T12:00:00'))===query)selected=query
  field.value=selected
  note.value=saved(selected)
  list()
})()
