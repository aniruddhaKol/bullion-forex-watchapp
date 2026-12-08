export const RATES_API='https://mbyyesfvbpdttztiopfd.supabase.co/functions/v1/bullion-forex'
export function positive(value) {
  if (typeof value !== 'number' || !isFinite(value) || value <= 0) throw new Error('Invalid price')
  return value
}
export function indian(value) {
  const s = String(Math.round(positive(value)))
  return s.length <= 3 ? s : s.slice(0,-3).replace(/\B(?=(\d{2})+(?!\d))/g,',')+','+s.slice(-3)
}

export function indianDate(date, now=Date.now()) {
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false
  const parsed=Date.parse(date+'T00:00:00Z')
  if(!isFinite(parsed)||new Date(parsed).toISOString().slice(0,10)!==date)return false
  return date<=new Date(now+19800000).toISOString().slice(0,10)
}
const UNITS={gold:'INR/10g',silver:'INR/100g',platinum:'INR/10g',usd:'INR',eur:'INR',gbp:'INR'}
function quote(rates,key,now) {
  const r=rates[key]
  if(!r||r.unit!==UNITS[key]||!indianDate(r.date,now))throw new Error('Invalid '+key)
  positive(r.value)
  return r
}
// Converts one bullion-forex API response into independent watch rate groups.
// Invalid groups are omitted; the API's error codes are passed through.
export function parseApi(body, now=Date.now()) {
  if(!body||body.v!==1||!body.rates||typeof body.rates!=='object')throw new Error('Invalid API response')
  const out={errors:Array.isArray(body.errors)?body.errors.filter(e=>e&&typeof e.code==='string'&&/^E\d{3,5}$/.test(e.code)).map(e=>({rate:String(e.rate),code:e.code})):[]}
  ;['gold','silver','platinum'].forEach(metal=>{
    try {
      const r=quote(body.rates,metal,now),ibja=r.source==='IBJA'
      if(!ibja&&!(metal==='platinum'&&r.source==='INTL'))throw new Error('Invalid source')
      if(ibja&&r.session!=='AM'&&r.session!=='PM')throw new Error('Invalid session')
      out[metal]={[metal]:r.value,[metal+'At']:r.date,[metal+'Session']:ibja?r.session:null,[metal+'Source']:r.source}
    } catch(e){}
  })
  try {
    const usd=quote(body.rates,'usd',now),eur=quote(body.rates,'eur',now),gbp=quote(body.rates,'gbp',now)
    out.forex={usd:usd.value,eur:eur.value,gbp:gbp.value,fxDate:usd.date}
  } catch(e){}
  return out
}
