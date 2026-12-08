const fs=require('fs')
const {logic}=require('./watch-scene.cjs')
;(async()=>{
 const r=await fetch(logic.RATES_API,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('HTTP '+r.status)
 const body=await r.json(),out=logic.parseApi(body),rates={}
 console.log('API status '+body.status+(body.errors.length?' '+JSON.stringify(body.errors):''))
 logic.RATE_GROUPS.forEach(group=>{
  if(out[group]){Object.assign(rates,out[group]);rates[group+'FetchedAt']=Date.now();console.log(group+': valid '+(out[group][group+'At']||out[group].fxDate)+' '+(out[group][group+'Session']||out[group][group+'Source']||''))}
  else{console.log(group+': missing');process.exitCode=1}
 })
 fs.writeFileSync('live-feed-api-check.json',JSON.stringify(rates,null,2))
})().catch(error=>{console.error(error);process.exitCode=1})
