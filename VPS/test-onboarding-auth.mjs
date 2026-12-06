import assert from 'node:assert/strict'
import {onboardingRequest} from './src/api/onboarding.js'
await assert.rejects(()=>onboardingRequest({body:{access_token:'bad'},supabase:{auth:{getUser:async()=>({error:{},data:{}})}},config:{}}),/ログイン/)
await assert.rejects(()=>onboardingRequest({body:{},supabase:{auth:{getUser:async()=>({data:{user:{id:'x'}}})},from:()=>({select:()=>({eq:async()=>({data:[{role:'lp_dashboard'}]})})})},config:{}}),/管理者/)
console.log('Onboarding authorization: 2 checks passed')
