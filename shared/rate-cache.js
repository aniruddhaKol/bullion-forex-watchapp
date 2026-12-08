import { indianDate } from './rates'
export const CACHE_KEY='rates-api-v1'
export const RATE_GROUPS=['gold','silver','platinum','forex']
export const RELOAD_AFTER=86400000
export function validGroup(rates,group,now=Date.now()) {
  if(!rates)return false
  const keys=group==='forex'?['usd','eur','gbp']:[group]
  if(!keys.every(key=>typeof rates[key]==='number'&&isFinite(rates[key])&&rates[key]>0))return false
  if(group==='forex')return true
  const source=rates[group+'Source']
  if(group==='platinum'&&source==='INTL')return true
  return source==='IBJA'&&indianDate(rates[group+'At'],now)&&['AM','PM'].indexOf(rates[group+'Session'])!==-1
}
// Rates under 24 hours old are not reloaded on open (a tap always reloads).
export function freshGroup(rates,group,now=Date.now()) {
  if(!validGroup(rates,group,now))return false
  const stamp=rates[group+'FetchedAt']
  return typeof stamp==='number'&&isFinite(stamp)&&stamp<=now&&now-stamp<RELOAD_AFTER
}
// v1.0.14-v1.0.16 cache: IBJA gold/silver via TrackLivePrice, international platinum.
export function migrateCache(rates) {
  const next={}
  if(!rates)return next
  ;['gold','silver'].forEach(metal=>{
    if(rates[metal+'Source']!=='IBJA via TrackLivePrice')return
    const moved={[metal]:rates[metal],[metal+'At']:rates[metal+'At'],[metal+'Session']:rates[metal+'Session'],[metal+'Source']:'IBJA'}
    if(validGroup(moved,metal)){Object.assign(next,moved);next[metal+'FetchedAt']=rates[metal+'FetchedAt']}
  })
  const platinum={platinum:rates.platinum,platinumAt:typeof rates.platinumAt==='string'?rates.platinumAt.slice(0,10):undefined,platinumSession:null,platinumSource:'INTL'}
  if(validGroup(platinum,'platinum')){Object.assign(next,platinum);next.platinumFetchedAt=rates.platinumFetchedAt}
  if(validGroup(rates,'forex')){
    ;['usd','eur','gbp','fxDate','forexFetchedAt'].forEach(key=>{if(rates[key]!==undefined)next[key]=rates[key]})
  }
  return next
}
