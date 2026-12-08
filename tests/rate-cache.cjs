const assert=require('assert')
const {logic,scene,tick}=require('./watch-scene.cjs')
const now=Date.parse('2026-12-08T12:00:00Z'),min=60000,day=86400000,date='2026-12-08'
const r={gold:129053,goldAt:date,goldSession:'AM',goldSource:'IBJA',silver:15760,silverAt:date,silverSession:'PM',silverSource:'IBJA',
 platinum:48847,platinumAt:date,platinumSession:'AM',platinumSource:'IBJA',usd:92.73,eur:100.75,gbp:120.41,fxDate:'2026-12-07'}
const cache=(age=0)=>({...r,goldFetchedAt:now-age,silverFetchedAt:now-age,platinumFetchedAt:now-age,forexFetchedAt:now-age})
const stored=rates=>({[logic.CACHE_KEY]:JSON.stringify(rates)})
const groups=(v,extra={})=>({gold:{gold:v.gold,goldAt:date,goldSession:'PM',goldSource:'IBJA'},silver:{silver:v.silver,silverAt:date,silverSession:'PM',silverSource:'IBJA'},
 platinum:{platinum:v.platinum,platinumAt:date,platinumSession:null,platinumSource:'INTL'},forex:{usd:93,eur:101,gbp:121,fxDate:date},errors:[],...extra})
assert(logic.freshGroup(cache(day-1),'gold',now));assert(!logic.freshGroup(cache(day),'gold',now),'24-hour reload boundary')
assert(!logic.freshGroup({...cache(),goldFetchedAt:now+1},'gold',now),'Future stamp')
assert(!logic.validGroup({...r,goldSource:'IBJA via TrackLivePrice'},'gold',now));assert(!logic.validGroup({...r,goldSource:'INTL'},'gold',now))
assert(logic.validGroup({...r,platinumSource:'INTL',platinumSession:null},'platinum',now));assert(!logic.validGroup({...r,platinumSession:null},'platinum',now))
assert(!logic.indianDate('2026-02-30',now));assert(!logic.indianDate('2026-12-09',now))
;(async()=>{
 const fresh=scene(stored(cache(day-1)),now);assert.equal(fresh.requests,0,'Open: under 24 h, no reload');fresh.page.refresh();assert.equal(fresh.requests,0)
 fresh.widgets.find(w=>w.src==='background.png').events[1]();assert.equal(fresh.requests,1,'Tap always reloads');fresh.pending.resolve(groups({gold:130000,silver:16000,platinum:47000}));await tick()
 fresh.page.labels.gold.events[1]();assert.equal(fresh.requests,2,'Tap reloads even just after a reload');fresh.page.onDestroy()
 const expired=scene(stored(cache(day)),now);assert.equal(expired.requests,1);assert.equal(JSON.stringify(expired.requestArgs),'{"method":"GET_RATES"}')
 expired.pending.resolve(groups({gold:130000,silver:16000,platinum:47000}));await tick()
 const saved=JSON.parse(expired.stored[logic.CACHE_KEY]);assert.equal(saved.gold,130000);assert.equal(saved.goldFetchedAt,now);assert.equal(saved.usd,93)
 assert.equal(expired.page.labels.platinum.text,'47,000');expired.page.onDestroy()
 // Partial: missing silver keeps cached silver and shows the API code in the date band
 const partial=scene(stored(cache(day)),now),p=groups({gold:130000,silver:1,platinum:47000},{errors:[{rate:'silver',code:'E201'}]});delete p.silver
 partial.pending.resolve(p);await tick()
 const kept=JSON.parse(partial.stored[logic.CACHE_KEY]);assert.equal(kept.silver,15760);assert.equal(kept.silverFetchedAt,now-day)
 assert.equal(partial.page.labels.silver.text,'15,760');assert.equal(partial.page.labels.date.text,'E201 · TAP');partial.page.onDestroy()
 // No cached value: the code replaces the missing figure
 const empty=scene({},now),q=groups({gold:130000,silver:1,platinum:47000},{errors:[{rate:'silver',code:'E201'}]});delete q.silver
 empty.pending.resolve(q);await tick();assert.equal(empty.page.labels.silver.text,'E201');assert.equal(empty.page.labels.silverCurrency.text,'');empty.page.onDestroy()
 const down=scene({},now);down.pending.resolve({errors:[{rate:'all',code:'E901'}]});await tick()
 assert.equal(down.page.labels.gold.text,'E901');assert.equal(down.page.labels.date.text,'E901 · TAP');down.page.onDestroy()
 const offline=scene(stored(cache(day)),now),old=offline.stored[logic.CACHE_KEY];offline.pending.reject(new Error('timeout'));await tick()
 assert.equal(offline.stored[logic.CACHE_KEY],old);assert.equal(offline.page.labels.gold.text,'1,29,053');assert.equal(offline.page.labels.date.text,'OFFLINE · TAP');offline.page.onDestroy()
 // v1.0.16 cache: IBJA gold/silver, international platinum and forex carried over; old keys removed
 const previous={gold:129000,goldAt:date,goldSession:'AM',goldSource:'IBJA via TrackLivePrice',goldPurity:'999',goldUnit:'INR per gram',goldFetchedAt:now-min,
  silver:15700,silverAt:date,silverSession:'AM',silverSource:'IBJA via TrackLivePrice',silverFetchedAt:now-min,
  platinum:46000,platinumAt:date+'T09:00:00Z',platinumSource:'International spot estimate',platinumInr:92,platinumFetchedAt:now-min,usd:92,eur:100,gbp:120,fxDate:date,forexFetchedAt:now-min}
 const migrated=scene({'rates-ibja-999-v1':JSON.stringify(previous),'rates-100g-v2':'{}'},now)
 assert.equal(migrated.page.labels.gold.text,'1,29,000');assert.equal(migrated.page.labels.platinum.text,'46,000');assert.equal(migrated.requests,0,'Migrated stamps still fresh')
 assert(!('rates-ibja-999-v1' in migrated.stored)&&!('rates-100g-v2' in migrated.stored));migrated.page.onDestroy()
 const peek=scene(stored(cache()),now),normal=peek.page.labels.date.text
 peek.page.showUpdates();assert.equal(peek.page.labels.date.text,'AU: 08 DEC AM');assert.equal(peek.haptics.filter(x=>x===1).length,1)
 for(const [at,next] of [[3000,'AG: 08 DEC PM'],[6000,'PT: 08 DEC AM'],[9000,'FX: 07 DEC'],[12000,normal]]){
  peek.timers.find(t=>t.delay===at-250).fn();peek.page.clock();assert.equal(peek.page.labels.date.text,'')
  peek.timers.find(t=>t.delay===at).fn();assert.equal(peek.page.labels.date.text,next)
 }
 assert.equal(peek.requests,0);peek.page.onDestroy()
 const intl=scene(stored({...cache(),platinumSource:'INTL',platinumSession:null}),now);intl.page.showUpdates()
 intl.timers.find(t=>t.delay===6000).fn();assert.equal(intl.page.labels.date.text,'PT: 08 DEC EST');intl.page.onDestroy()
 console.log('PASS 24 h reload on open, tap always reloads, IBJA/INTL validation, partial merge, error codes in values/date, offline fallback, v1.0.16 migration, quote peek')
})().catch(error=>{console.error(error);process.exitCode=1})
