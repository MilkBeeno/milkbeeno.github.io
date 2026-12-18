(()=>{
  const rankings=['amount','cap','change','speed']
  function market(code){
    if(/^6\d{5}$/.test(code))return 'SH'
    if(/^[03]\d{5}$/.test(code))return 'SZ'
    if(/^(?:[48]\d{5}|92\d{4})$/.test(code))return 'BJ'
    return null
  }
  window.stockSource={
    async load({ranking='amount',direction='desc',limit=50}={}){
      if(!rankings.includes(ranking))throw new Error('Unknown ranking')
      const response=await fetch('data/stocks.json',{cache:'no-store',signal:AbortSignal.timeout(8000)})
      if(!response.ok)throw new Error('Snapshot HTTP '+response.status)
      const snapshot=await response.json()
      const key=ranking+'-'+(ranking==='change'&&direction==='asc'?'asc':'desc')
      const result=snapshot.rankings?.[key]
      if(snapshot.version!==1||!Array.isArray(result?.rows)||result.rows.length<50||!Number.isFinite(Date.parse(result.fetchedAt)))throw new Error('Invalid snapshot')
      const rows=result.rows.slice(0,limit===20?20:50)
      if(rows.some(row=>market(row.code)!==row.market||typeof row.name!=='string'||['price','change','amount','cap','speed'].some(field=>row[field]!==null&&(typeof row[field]!=='number'||!Number.isFinite(row[field])))))throw new Error('Invalid snapshot security')
      rows.sort((a,b)=>{const left=a[ranking],right=b[ranking];if(left===null)return right===null?a.code.localeCompare(b.code):1;if(right===null)return -1;return (direction==='asc'?left-right:right-left)||a.code.localeCompare(b.code)})
      return {...result,rows,snapshot:true,source:'腾讯财经',sourceUrl:'https://stockapp.finance.qq.com/mstats/'}
    }
  }
})()
