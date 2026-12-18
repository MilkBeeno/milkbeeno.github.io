const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {collectCategory,normalize}=require('../scripts/update-sectors.cjs')
const {select,validate,money}=require('../sectors.js')
const raw=(i=0)=>({code:'pt018'+String(10000+i),name:'板块'+i,stock_type:'BK-HY-2',zdf:'1.25',turnover:'1000',zllr:'100',zllc:'90',zljlr:'10',zljlr_d5:'-20',zljlr_d20:'30',zgb:'10/20',lzg:{code:'sh600000',name:'浦发银行',zdf:'2.10'}})
test('normalizes CNY units and preserves absent order buckets',()=>{
  const row=normalize(raw(),'subindustry')
  assert.equal(row.mainIn,1000000);assert.equal(row.mainOut,900000);assert.equal(row.mainNet,100000)
  assert.equal(row.net5,-200000);assert.equal(row.net20,300000);assert.equal(row.turnover,10000000)
  assert.equal(row.upCount,10);assert.equal(row.memberCount,20)
  assert.equal(Object.hasOwn(row,'superLarge'),false)
})
test('missing values are not fabricated as zero',()=>{
  const row=normalize({...raw(),zllr:null,zllc:'-',zljlr_d5:'',zljlr_d20:null},'subindustry')
  assert.equal(row.mainIn,null);assert.equal(row.mainOut,null);assert.equal(row.net5,null);assert.equal(row.net20,null)
  assert.equal(money(null),'—');assert.equal(money(-1e8,true),'−1.00亿')
})
test('rejects inconsistent accounting, invalid categories and missing net flow',()=>{
  assert.throws(()=>normalize({...raw(),zljlr:'1000'},'subindustry'),/Inconsistent/)
  assert.throws(()=>normalize(raw(),'industry'),/Unexpected/)
  assert.throws(()=>normalize({...raw(),zljlr:null},'subindustry'),/Missing net/)
})
test('fetches complete pagination, including boards beyond the first hundred',async()=>{
  const calls=[]
  const result=await collectCategory('subindustry',async url=>{
    const p=new URL(url).searchParams,offset=Number(p.get('offset'));calls.push(offset)
    return {ok:true,json:async()=>({code:0,data:{total:124,rank_list:Array.from({length:Math.min(100,124-offset)},(_,i)=>raw(offset+i))}})}
  })
  assert.deepEqual(calls,[0,100]);assert.equal(result.rows.length,124);assert.equal(result.rows[123].name,'板块123')
})
test('rejects duplicate boards, partial pages and changing universes',async()=>{
  for(const mode of ['duplicate','partial','changed']){
    await assert.rejects(collectCategory('subindustry',async url=>{
      const offset=Number(new URL(url).searchParams.get('offset'))
      let rows=Array.from({length:Math.min(100,124-offset)},(_,i)=>raw(offset+i))
      if(mode==='duplicate'&&offset)rows[0]=raw(0)
      if(mode==='partial'&&offset)rows.pop()
      return {ok:true,json:async()=>({code:0,data:{total:mode==='changed'&&offset?125:124,rank_list:rows}})}
    }))
  }
})
const rows=[{...normalize(raw(0),'subindustry'),name:'半导体',mainNet:100,net5:-500,net20:null},{...normalize(raw(1),'subindustry'),name:'银行',mainNet:-200,net5:1000,net20:5},{...normalize(raw(2),'subindustry'),name:'软件开发',mainNet:50,net5:null,net20:-2}]
test('sorts signed net flows in both directions for each period',()=>{
  assert.deepEqual(select(rows,{period:'today'}).visible.map(r=>r.name),['半导体','软件开发','银行'])
  assert.deepEqual(select(rows,{period:'five',direction:'out'}).visible.map(r=>r.name),['半导体','银行','软件开发'])
  assert.deepEqual(select(rows,{period:'twenty',direction:'out'}).visible.map(r=>r.name),['软件开发','银行','半导体'])
})
test('search filters names and codes before counts, ranking and limiting',()=>{
  const result=select(rows,{query:'  银行 ',direction:'out',limit:1})
  assert.equal(result.all.length,1);assert.equal(result.outCount,1);assert.equal(result.inCount,0)
  assert.equal(result.mostOut.name,'银行');assert.equal(select(rows,{query:rows[0].code}).visible[0].name,'半导体')
  const five=select(rows,{period:'five',limit:'all'});assert.equal(five.missing,1);assert.equal(five.visible.length,3)
})
test('all real stored categories are complete and support every period',()=>{
  const snapshot=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/sectors.json'),'utf8'))
  for(const category of ['industry','subindustry','concept','region']){
    const dataset=validate(snapshot.datasets[category])
    for(const period of ['today','five','twenty']){
      const result=select(dataset.rows,{period,direction:'out',limit:'all'})
      assert.equal(result.visible.length,dataset.total)
      assert.ok(result.inCount+result.outCount+result.missing<=dataset.total)
    }
  }
})
test('rejects corrupt or incomplete client snapshots',()=>{
  const row=normalize(raw(),'subindustry')
  assert.throws(()=>validate({rows:[row],total:2,fetchedAt:new Date().toISOString()}))
  assert.throws(()=>validate({rows:[row,row],total:2,fetchedAt:new Date().toISOString()}))
  assert.throws(()=>validate({rows:[{...row,mainIn:-100}],total:1,fetchedAt:new Date().toISOString()}))
})

test('column sort includes positive, zero and negative amounts, with missing values last',()=>{
 const extra=[...rows,{...rows[0],code:'ptZERO',mainNet:0},{...rows[0],code:'ptOUT',mainNet:-500},{...rows[0],code:'ptMISSING',mainNet:null}]
 assert.deepEqual(select(extra,{direction:'out'}).visible.map(row=>row.mainNet),[-500,-200,0,50,100,null])
 assert.deepEqual(select(extra,{direction:'in'}).visible.map(row=>row.mainNet),[100,50,0,-200,-500,null])
})
