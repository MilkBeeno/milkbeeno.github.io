const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const tick=()=>new Promise(setImmediate)
function harness(fetcher){
  const window={}
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../stocks-source.js'),'utf8'),{window,fetch:fetcher,AbortSignal,Date})
  return options=>window.stockSource.load(options)
}
const saved=()=>JSON.parse(fs.readFileSync(path.join(__dirname,'../data/stocks.json'),'utf8'))
for(const [ranking,direction] of [['amount','desc'],['cap','desc'],['change','desc'],['change','asc'],['speed','desc']]){
  test(`${ranking} ${direction}: loads only Tencent snapshot with correct ranking and limit`,async()=>{
    const snapshot=saved(),requests=[]
    const load=harness(async url=>{requests.push(url);return {ok:true,json:async()=>snapshot}})
    const result=await load({ranking,direction,limit:50})
    assert.deepEqual(requests,['data/stocks.json'])
    assert.equal(result.rows.length,50);assert.equal(result.source,'腾讯财经')
    assert.equal(result.rows[0].code,snapshot.rankings[ranking+'-'+direction].rows[0].code)
    assert.equal(result.snapshot,true)
    assert.equal(Object.hasOwn(result,'fallbackReason'),false)
  })
}
test('rejects unavailable, malformed and non-A-share snapshots',async()=>{
  await assert.rejects(harness(async()=>({ok:false,status:503}))({}),/503/)
  await assert.rejects(harness(async()=>({ok:true,json:async()=>({})}))({}),/Invalid snapshot/)
  const snapshot=saved();snapshot.rankings['amount-desc'].rows[0].code='510300'
  await assert.rejects(harness(async()=>({ok:true,json:async()=>snapshot}))({}),/Invalid snapshot security/)
})

function pageHarness(){
  class Element{
    constructor(){this.children=[];this.dataset={};this.attrs={};this.listeners={};this.hidden=false;this.textContent=''}
    append(...items){this.children.push(...items)}
    replaceChildren(...items){this.children=items.flatMap(item=>item.fragment?item.children:item)}
    setAttribute(name,value){this.attrs[name]=value}
    removeAttribute(name){delete this.attrs[name]}
    addEventListener(name,fn){this.listeners[name]=fn}
  }
  const elements=new Map()
  const get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)}
  const rankings=['amount','cap','change','speed'].map(ranking=>{const b=new Element();b.dataset.ranking=ranking;return b})
  const directions=['desc','asc'].map(direction=>{const b=new Element();b.dataset.direction=direction;return b})
  const headers=['amount','cap','change','speed'].map(field=>{const th=new Element();th.dataset.field=field;return th})
  const pending=[]
  const document={querySelector:get,querySelectorAll:selector=>({'[data-ranking]':rankings,'[data-direction]':directions,'[data-field]':headers}[selector]||[]),createElement:()=>new Element(),createDocumentFragment:()=>Object.assign(new Element(),{fragment:true})}
  const window={stockSource:{load:options=>new Promise((resolve,reject)=>pending.push({options,resolve,reject}))}}
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../stocks.js'),'utf8'),{document,window,console:{warn(){}}})
  return {get,rankings,directions,headers,pending}
}
const result=(name='平安银行')=>({rows:[{code:'000001',market:'SZ',name,price:11.5,change:1.25,amount:123456789,cap:222222222222,speed:-0.12}],updatedAt:'2026-12-18T03:30:00Z',source:'腾讯财经',sourceUrl:'https://stockapp.finance.qq.com/mstats/'})
test('renders currency, percent and source timestamp accurately',async()=>{
  const h=pageHarness();h.pending[0].resolve(result());await tick()
  const row=h.get('#stock-rows').children[0]
  assert.equal(row.children[2].textContent,'11.50')
  assert.equal(row.children[3].textContent,'+1.25%')
  assert.equal(row.children[4].textContent,'1.23亿')
  assert.equal(row.children[5].textContent,'2222.22亿')
  assert.equal(row.children[6].textContent,'-0.12%')
  assert.equal(row.children[3].className,'stock-up');assert.equal(row.children[6].className,'stock-down')
  assert.match(h.get('#stock-status').textContent,/11:30:00/)
  assert.equal(h.get('#stock-refresh').disabled,false)
})
test('rapid switching ignores older results',async()=>{
  const h=pageHarness();h.headers[1].listeners.click()
  h.pending[1].resolve(result('新榜单'));await tick()
  h.pending[0].resolve(result('旧榜单'));await tick()
  assert.equal(h.get('#stock-rows').children[0].children[1].children[0].textContent,'新榜单')
  assert.equal(h.pending[1].options.ranking,'cap')
})
test('clicking a column switches ranking and toggles ascending or descending',()=>{
 const h=pageHarness();h.headers[2].listeners.click()
 assert.equal(h.pending[1].options.ranking,'change');assert.equal(h.pending[1].options.direction,'desc')
 h.headers[2].listeners.click()
 assert.equal(h.pending[2].options.direction,'asc')
 assert.match(h.headers[2].attrs['aria-label'],/从小到大/)
})
test('failure enables retry and does not leave stale rows under a new ranking',async()=>{
  const h=pageHarness();h.pending[0].resolve(result());await tick()
  h.headers[3].listeners.click()
  assert.equal(h.get('#stock-rows').children.length,0)
  h.pending[1].reject(new Error('Unavailable'));await tick()
  assert.match(h.get('#stock-status').textContent,/重试/)
  assert.equal(h.get('#stock-refresh').disabled,false)
  h.get('#stock-refresh').listeners.click()
  assert.equal(h.pending[2].options.ranking,'speed')
})
test('default list requests fifty stocks',()=>{
 const h=pageHarness();assert.equal(h.pending[0].options.limit,50)
})

test('snapshot presentation distinguishes retrieval time from quote time',async()=>{
  const h=pageHarness();h.pending[0].resolve({...result(),updatedAt:null,fetchedAt:new Date().toISOString(),snapshot:true})
  await tick()
  assert.match(h.get('#stock-status').textContent,/获取于/)
  assert.match(h.get('#stock-status').textContent,/源未提供逐股行情时间/)
})

const {collect}=require('../scripts/update-stocks.cjs')
function quotePayload(sort,direct){
  const rows=Array.from({length:50},(_,i)=>({code:'sh'+String(600000+i),name:'测试股票'+i,zxj:'12.50',turnover:String(100-i),zsz:String(100-i),zdf:String(100-i),speed:String(100-i)}))
  if(direct==='up')rows.reverse()
  return {code:0,data:{rank_list:rows,total:5900}}
}
test('collector validates all five rankings and converts Tencent currency units',async()=>{
  const calls=[]
  const snapshot=await collect(async url=>{
    const p=new URL(url).searchParams;calls.push([p.get('sort_type'),p.get('direct')])
    return {ok:true,json:async()=>quotePayload(p.get('sort_type'),p.get('direct'))}
  })
  assert.equal(Object.keys(snapshot.rankings).length,5)
  assert.deepEqual(calls,[['turnover','down'],['marketValue','down'],['priceRatio','down'],['priceRatio','up'],['speed','down']])
  const stock=snapshot.rankings['amount-desc'].rows[0]
  assert.equal(stock.amount,1000000);assert.equal(stock.cap,10000000000)
  assert.equal(snapshot.rankings['speed-desc'].rows.length,50)
})
test('collector rejects unsorted responses, incomplete lists, and non-A-share symbols',async()=>{
  for(const mutate of [p=>p.data.rank_list.reverse(),p=>p.data.rank_list.pop(),p=>{p.data.rank_list[0].code='sh510300'}]){
    await assert.rejects(collect(async()=>{const p=quotePayload('', 'down');mutate(p);return {ok:true,json:async()=>p}}))
  }
})
