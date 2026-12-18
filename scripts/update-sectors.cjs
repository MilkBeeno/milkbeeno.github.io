const fs=require('node:fs/promises')
const path=require('node:path')
const categories={industry:{type:'hy',label:'一级行业',stockType:'BK-HY-1'},subindustry:{type:'hy2',label:'细分行业',stockType:'BK-HY-2'},concept:{type:'gn',label:'概念板块',stockType:'BK-GN'},region:{type:'dy',label:'地域板块',stockType:'BK-DY'}}
const number=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&value!=='-'&&Number.isFinite(Number(value))?Number(value):null
const money=value=>number(value)===null?null:number(value)*10000
function normalize(row,category){
  if(!/^pt[a-zA-Z0-9]+$/.test(row.code)||typeof row.name!=='string'||!row.name.trim()||!String(row.stock_type).startsWith(categories[category].stockType))throw new Error('Unexpected sector '+row.code)
  const mainIn=money(row.zllr),mainOut=money(row.zllc),mainNet=money(row.zljlr)
  if(mainNet===null)throw new Error('Missing net flow '+row.code)
  if(mainIn!==null&&mainIn<0||mainOut!==null&&mainOut<0)throw new Error('Negative gross flow '+row.code)
  // Source rounds amounts to 0.01 ten-thousand CNY. Check its accounting.
  if(mainIn!==null&&mainOut!==null&&Math.abs(mainIn-mainOut-mainNet)>500)throw new Error('Inconsistent net flow '+row.code)
  const breadth=/^(\d+)\/(\d+)$/.exec(String(row.zgb||''))
  const leader=row.lzg
  return {code:row.code,name:row.name,change:number(row.zdf),turnover:money(row.turnover),mainIn,mainOut,mainNet,net5:money(row.zljlr_d5),net10:money(row.zljlr_d10),net20:money(row.zljlr_d20),upCount:breadth?Number(breadth[1]):null,memberCount:breadth?Number(breadth[2]):null,leader:leader&&typeof leader.name==='string'?{code:leader.code,name:leader.name,change:number(leader.zdf)}:null}
}
async function collectCategory(category,fetcher=fetch){
  if(!Object.hasOwn(categories,category))throw new Error('Unknown sector category')
  const rows=[],seen=new Set()
  let total=null
  // Fetch the entire universe; reject duplicate/missing rows if intraday
  // changes shift the provider's pagination rather than publishing a partial list.
  for(let offset=0;total===null||offset<total;offset+=100){
    const params=new URLSearchParams({board_type:categories[category].type,sort_type:'netMainIn',direct:'down',offset:String(offset),count:'100'})
    const response=await fetcher('https://proxy.finance.qq.com/cgi/cgi-bin/rank/pt/getRank?'+params,{signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw new Error('Tencent HTTP '+response.status)
    const payload=await response.json(),data=payload.data
    if(payload.code!==0||!Array.isArray(data?.rank_list)||!Number.isInteger(data.total)||data.total<=0||data.total>3000)throw new Error('Invalid sector response')
    if(total!==null&&total!==data.total)throw new Error('Sector universe changed during pagination')
    total=data.total
    if(data.rank_list.length!==Math.min(100,total-offset))throw new Error('Incomplete sector page')
    for(const record of data.rank_list){
      if(seen.has(record.code))throw new Error('Duplicate sector '+record.code)
      seen.add(record.code);rows.push(normalize(record,category))
    }
  }
  if(rows.length!==total)throw new Error('Incomplete sector universe')
  return {label:categories[category].label,rows,total,fetchedAt:new Date().toISOString(),updatedAt:null,source:'腾讯财经',sourceUrl:'https://stockapp.finance.qq.com/mstats/',unavailable:['superLarge','large','medium','small']}
}
async function update(){
  const destination=path.join(__dirname,'../data/sectors.json')
  let previous={}
  try{previous=JSON.parse(await fs.readFile(destination,'utf8'))}catch{}
  const datasets={...previous.datasets},failures=[]
  for(const category of Object.keys(categories)){
    try{datasets[category]=await collectCategory(category);console.log(category,datasets[category].rows.length,'real sectors')}catch(error){failures.push(category);console.error(category+': previous data preserved:',error.message)}
  }
  if(Object.keys(categories).some(category=>!datasets[category]))throw new Error('Missing initial sector datasets: '+failures.join(', '))
  if(failures.length===Object.keys(categories).length)throw new Error('No sector source available; previous file preserved')
  const snapshot={version:1,generatedAt:new Date().toISOString(),datasets}
  await fs.writeFile(destination+'.tmp',JSON.stringify(snapshot,null,2)+'\n')
  await fs.rename(destination+'.tmp',destination)
  console.log('Updated sector snapshot:',snapshot.generatedAt)
}
if(require.main===module){
  let running=false
  const run=async()=>{if(running)return;running=true;try{await update()}catch(error){console.error(error.message);if(!process.argv.includes('--watch'))process.exitCode=1}finally{running=false}}
  run()
  if(process.argv.includes('--watch'))setInterval(()=>{
    const china=new Date(Date.now()+8*3600000),minute=china.getUTCHours()*60+china.getUTCMinutes()
    if(china.getUTCDay()>0&&china.getUTCDay()<6&&((minute>=555&&minute<=695)||(minute>=775&&minute<=910)))run()
  },60000)
}
module.exports={collectCategory,normalize,categories}
