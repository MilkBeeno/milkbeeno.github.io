const fs=require('node:fs/promises')
const path=require('node:path')
const targets=[['amount-desc','turnover','down','amount'],['cap-desc','marketValue','down','cap'],['change-desc','priceRatio','down','change'],['change-asc','priceRatio','up','change'],['speed-desc','speed','down','speed']]
const numeric=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&String(value)!=='-'&&Number.isFinite(Number(value))?Number(value):null
async function collect(fetcher=fetch){
  const rankings={}
  for(const [key,sort,direct,field] of targets){
    const params=new URLSearchParams({_appver:'11.17.0',board_code:'aStock',sort_type:sort,direct,offset:'0',count:'50'})
    const response=await fetcher('https://proxy.finance.qq.com/cgi/cgi-bin/rank/hs/getBoardRankList?'+params,{signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw new Error('Tencent HTTP '+response.status)
    const payload=await response.json()
    if(payload.code!==0||!Array.isArray(payload.data?.rank_list)||payload.data.rank_list.length!==50)throw new Error('Incomplete '+key+' ranking')
    const rows=payload.data.rank_list.map(row=>{
      if(!/^(?:sh6\d{5}|sz[03]\d{5}|bj(?:[48]\d{5}|92\d{4}))$/.test(row.code)||typeof row.name!=='string')throw new Error('Unexpected security '+row.code)
      return {code:row.code.slice(2),market:row.code.slice(0,2).toUpperCase(),name:row.name,price:numeric(row.zxj),change:numeric(row.zdf),amount:numeric(row.turnover)===null?null:numeric(row.turnover)*10000,cap:numeric(row.zsz)===null?null:numeric(row.zsz)*100000000,speed:numeric(row.speed)}
    })
    if(new Set(rows.map(row=>row.market+row.code)).size!==rows.length)throw new Error('Duplicate security in '+key)
    const values=rows.map(row=>row[field])
    if(values.some(value=>value===null)||values.some((value,index)=>index>0&&(direct==='up'?value<values[index-1]:value>values[index-1])))throw new Error('Invalid upstream order: '+key)
    rankings[key]={rows,fetchedAt:new Date().toISOString(),updatedAt:null,source:'腾讯财经',sourceUrl:'https://stockapp.finance.qq.com/mstats/'}
  }
  return {version:1,generatedAt:new Date().toISOString(),rankings}
}
async function update(){
  const snapshot=await collect(),destination=path.join(__dirname,'../data/stocks.json')
  await fs.writeFile(destination+'.tmp',JSON.stringify(snapshot,null,2)+'\n')
  await fs.rename(destination+'.tmp',destination)
  console.log('Updated top-50 A-share rankings:',snapshot.generatedAt)
}
if(require.main===module){
  let running=false
  const run=async()=>{if(running)return;running=true;try{await update()}catch(error){console.error('Stock update failed; previous snapshot preserved:',error.message);if(!process.argv.includes('--watch'))process.exitCode=1}finally{running=false}}
  run()
  if(process.argv.includes('--watch'))setInterval(()=>{
    const china=new Date(Date.now()+8*3600000),minute=china.getUTCHours()*60+china.getUTCMinutes()
    if(china.getUTCDay()>0&&china.getUTCDay()<6&&((minute>=555&&minute<=695)||(minute>=775&&minute<=910)))run()
  },60000)
}
module.exports={collect}
