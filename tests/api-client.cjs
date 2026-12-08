const vm=require('vm'),assert=require('assert')
const {logic,source}=require('./watch-scene.cjs')
const today=new Date(Date.now()+19800000).toISOString().slice(0,10)
const good=()=>({v:1,status:'ok',day:today,errors:[],rates:{
 gold:{value:129053,unit:'INR/10g',date:today,session:'AM',source:'IBJA'},silver:{value:15760,unit:'INR/100g',date:today,session:'PM',source:'IBJA'},
 platinum:{value:48847,unit:'INR/10g',date:today,session:'AM',source:'IBJA'},
 usd:{value:92.73,unit:'INR',date:today},eur:{value:100.75,unit:'INR',date:today},gbp:{value:120.41,unit:'INR',date:today}}})
async function request(respond){
 let service,handler,reply,calls=[]
 const context={isFinite,Promise,setTimeout,clearTimeout,JSON,Date,
  MessageBuilder:class{listen(){}on(_,fn){handler=fn}buf2Json(x){return x}},AppSideService:s=>{service=s},
  fetch:async({url})=>{calls.push(url);return respond()}}
 vm.runInNewContext(source('shared/rates.js')+'\n'+source('app-side/index.js'),context);service.onInit()
 await handler({request:{payload:{method:'GET_RATES'}},response:({data})=>{reply=data}})
 return {reply,calls}
}
;(async()=>{
 let r=await request(()=>({status:200,body:JSON.stringify(good())}))
 assert.equal(r.calls.length,1);assert.equal(r.calls[0],logic.RATES_API)
 assert.equal(r.reply.gold.gold,129053);assert.equal(r.reply.gold.goldSession,'AM');assert.equal(r.reply.silver.silverSession,'PM')
 assert.equal(r.reply.platinum.platinumSource,'IBJA');assert.equal(r.reply.forex.eur,100.75);assert.equal(r.reply.forex.fxDate,today);assert.deepEqual(r.reply.errors,[])
 // INTL platinum fallback, missing silver, codes passed through (malformed codes dropped)
 const partial=good();partial.status='partial';partial.rates.platinum={value:47000,unit:'INR/10g',date:today,session:null,source:'INTL'};partial.rates.silver=null
 partial.errors=[{rate:'silver',code:'E201'},{rate:'x',code:'bad'}]
 r=await request(()=>({status:200,body:partial}))
 assert.equal(r.reply.platinum.platinumSource,'INTL');assert.equal(r.reply.platinum.platinumSession,null);assert(!r.reply.silver)
 assert.deepEqual(JSON.parse(JSON.stringify(r.reply.errors)),[{rate:'silver',code:'E201'}])
 // Each malformed rate is dropped on its own
 for(const [key,change] of [['gold',{unit:'INR/g'}],['gold',{source:'INTL'}],['gold',{session:null}],['silver',{value:-1}],['silver',{value:'15760'}],['gold',{date:'2099-01-01'}],['gold',{date:'2026-02-30'}],['usd',{unit:'USD'}]]){
  const body=good();body.rates[key]={...body.rates[key],...change}
  const out=logic.parseApi(body),group=['usd','eur','gbp'].includes(key)?'forex':key
  assert(!out[group],key+' '+JSON.stringify(change));assert(out.gold||group==='gold')
 }
 r=await request(()=>{throw new Error('offline')});assert.equal(r.reply.errors[0].code,'E901')
 r=await request(()=>({status:503,body:'{}'}));assert.equal(r.reply.errors[0].code,'E901')
 r=await request(()=>({status:200,body:'<html>'}));assert.equal(r.reply.errors[0].code,'E902')
 r=await request(()=>({status:200,body:{v:2,rates:{}}}));assert.equal(r.reply.errors[0].code,'E902')
 console.log('PASS one API call, IBJA/INTL platinum, per-rate validation, error-code pass-through, E901/E902')
})().catch(error=>{console.error(error);process.exitCode=1})
