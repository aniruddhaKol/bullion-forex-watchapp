import { MessageBuilder } from '../shared/message-side'
import { RATES_API, parseApi } from '../shared/rates'
const bridge = new MessageBuilder()
async function json(url) {
  let timer,response
  try {
    response=await Promise.race([
      fetch({url,method:'GET'}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('API timeout')),20000)})
    ])
  } finally {if(timer)clearTimeout(timer)}
  if (response.status && (response.status < 200 || response.status >= 300)) throw new Error('HTTP '+response.status)
  return response.body
}
AppSideService({
  onInit() {
    bridge.listen(() => {})
    bridge.on('request', async ctx => {
      const req = bridge.buf2Json(ctx.request.payload)
      if (!req || req.method !== 'GET_RATES') {ctx.response({data:{errors:[{rate:'all',code:'E902'}]}});return}
      let body
      try {body=await json(RATES_API)} catch(e) {ctx.response({data:{errors:[{rate:'all',code:'E901'}]}});return}
      try {ctx.response({data:parseApi(typeof body==='string'?JSON.parse(body):body)})} catch(e) {ctx.response({data:{errors:[{rate:'all',code:'E902'}]}})}
    })
  },onRun(){},onDestroy(){}
})
