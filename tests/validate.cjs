const fs=require('fs'),assert=require('assert'),vm=require('vm')
const {logic,scene,tick,source}=require('./watch-scene.cjs')
const now=Date.now(),today=new Date(now+19800000).toISOString().slice(0,10)
const api=(gold,silver,platinum,usd,eur,gbp,ptSource='IBJA')=>({v:1,status:'ok',day:today,errors:[],rates:{
 gold:{value:gold,unit:'INR/10g',date:today,session:'AM',source:'IBJA'},silver:{value:silver,unit:'INR/100g',date:today,session:'AM',source:'IBJA'},
 platinum:{value:platinum,unit:'INR/10g',date:today,session:ptSource==='IBJA'?'AM':null,source:ptSource},
 usd:{value:usd,unit:'INR',date:today},eur:{value:eur,unit:'INR',date:today},gbp:{value:gbp,unit:'INR',date:today}}})
const parsed=logic.parseApi(api(1000,10000,1000,100,125,200))
const config=JSON.parse(fs.readFileSync('app.json','utf8'))
assert.equal(config.app.appId,1130321);assert.equal(config.app.vender,'Aniruddha DuttaChowdhury');assert.equal(config.app._pikeCompatibled,1)
assert.equal(JSON.parse(fs.readFileSync('package.json')).name,'app.adc.bullionforex')
;(async()=>{
 const s=scene({},now,{width:Number(process.env.TEST_WIDTH)||432,height:Number(process.env.TEST_HEIGHT)||514})
 assert(s.page.busy);assert.equal(s.page.labels.gold.color,0xffdf4f)
 s.pending.resolve(parsed);await tick()
 assert.equal(s.page.labels.gold.text,'1,000');assert.equal(s.page.labels.silver.text,'10,000');assert.equal(s.page.labels.platinum.text,'1,000')
 assert.equal(s.page.labels.eur.text,'125.00');assert.equal(s.page.labels.gold.align_h,3);assert.equal(s.page.labels.goldCurrency.color,0xffdf4f)
 assert(!s.widgets.some(w=>/IBJA|EST/.test(w.text||'')),'No tags above metal values')
 assert.equal(s.page.labels.gold.color,0xffffff);assert(!s.page.busy)
 const screen={width:Number(process.env.TEST_WIDTH)||432,height:Number(process.env.TEST_HEIGHT)||514}
 for(const item of s.widgets){if(item.w)assert(item.x+item.w<=screen.width-4);if(item.h)assert(item.y+item.h<=screen.height-4)}
 for(const key of ['usd','eur','gbp'])assert.equal(s.page.labels[key].align_h,1)
 s.page.labels.time.events[1]();assert.equal(s.route,'pages/about','Clock tap opens attribution')
 s.page.rates={...s.page.rates,gold:9999999,silver:9999999,platinum:9999999};s.page.draw()
 for(const key of ['gold','silver','platinum'])assert(s.page.labels[key+'Currency'].x>=4+238*(screen.width-8)/432-1)
 if(fs.existsSync('live-feed-api-check.json'))s.page.rates=JSON.parse(fs.readFileSync('live-feed-api-check.json'));else s.page.rates=s.page.rates
 s.page.draw();s.page.status('READY')
 fs.writeFileSync('previews/preview-layout.json',JSON.stringify(s.widgets,null,2))
 s.page.showUpdates();fs.writeFileSync('previews/date-feedback-preview-layout.json',JSON.stringify(s.widgets,null,2))
 let about,aboutWidgets=[]
 vm.runInNewContext(source('pages/about.js'),{getDeviceInfo:()=>screen,setStatusBarVisible(){},widget:{TEXT:'TEXT'},align:{CENTER_H:1,CENTER_V:2},text_style:{WRAP:1},createWidget:(kind,p)=>aboutWidgets.push({kind,...p}),Page:p=>{about=p}})
 about.build()
 const aboutText=aboutWidgets.map(w=>w.text).join('\n')
 assert(aboutText.includes('IBJA (ibjarates.com)')&&aboutText.includes('Frankfurter')&&aboutText.includes('estimate')&&aboutText.includes('Aniruddha DuttaChowdhury')&&!aboutText.includes('TrackLivePrice'))
 for(const item of aboutWidgets){assert(item.x+item.w<=screen.width);assert(item.y+item.h<=screen.height)}
 fs.writeFileSync('previews/about-preview-layout.json',JSON.stringify(aboutWidgets,null,2))
 s.page.onDestroy();assert(!s.page.alive)
 for(const item of s.widgets.filter(w=>w.kind==='IMG'))assert(fs.existsSync('assets/432x514-amazfit-bip-max/'+item.src))
 console.log('PASS Indian units, runtime layout, estimate/IBJA labels, author/identity, attribution route, refresh/cleanup')
})().catch(error=>{console.error(error);process.exitCode=1})
