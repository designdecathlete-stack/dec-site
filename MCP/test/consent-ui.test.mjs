import test from 'node:test'
import assert from 'node:assert/strict'
import { mount } from '../../AILP/front/public/mcp.js'

for (const mode of ['opt-out','read','write','manage','deny','expired','list','no-permission']) {
  test('MCP consent: ' + mode, async t => {
    const user = {id:'viewer', email:'viewer@example.invalid'}
    const supabase = {auth:{getSession:async()=>({data:{session:{user}}})}}
    const calls = []
    let redirected
    for (const key of ['location','sessionStorage']) {
      const original = Object.getOwnPropertyDescriptor(globalThis,key)
      t.after(()=>original ? Object.defineProperty(globalThis,key,original) : Reflect.deleteProperty(globalThis,key))
    }
    Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{removeItem(){}}})
    Object.defineProperty(globalThis,'location',{configurable:true,value:{replace(url){redirected=url}}})
    const scopes = ['ailp:read']
    if (mode !== 'read') scopes.push('ailp:write')
    if (mode === 'manage') scopes.push('ailp:manage')
    t.mock.method(globalThis,'fetch',async (url,options)=>{
      calls.push({url,body:JSON.parse(options.body||'{}')})
      return {ok:mode!=='expired',json:async()=>({
        targets:[{id:'client',name:'A社'}],client_name:'<AI>',redirect_origin:'https://example.invalid',scopes,
        can_operate:mode!=='no-permission',connections:[],error_description:'期限切れ',
        redirect_url:'https://example.invalid/callback'
      })}
    })
    const button={dataset:{mcp:mode==='deny'?'deny':'approve'}}
    const select={value:'client'}
    const checkbox={checked:false}
    const root={
      querySelectorAll:()=>[button],
      querySelector(selector){
        if(selector==='[data-target]')return select
        if(selector==='[data-mcp-write]') return this.innerHTML.includes('data-mcp-write') ? checkbox : null
        return button
      }
    }
    await mount(root,{supabase,user,requestId:mode==='list'?null:'request'})
    assert.equal(calls.length,1)
    assert.doesNotMatch(root.innerHTML,/\$\{/)
    if(mode==='list'){
      assert.equal(calls[0].url,'/ailp-mcp/connections')
      assert.doesNotMatch(root.innerHTML,/data-mcp="approve"/)
      return
    }
    assert.equal(calls[0].url,'/ailp-mcp/consent?request_id=request')
    assert.doesNotMatch(root.innerHTML,/接続済みのAI/)
    if(mode==='expired'){
      assert.match(root.innerHTML,/期限切れ/)
      assert.doesNotMatch(root.innerHTML,/data-mcp="approve"/)
      return
    }
    assert.match(root.innerHTML,/&lt;AI&gt;/)
    const selected = !['read','no-permission'].includes(mode)
    assert.equal(root.innerHTML.includes('data-mcp-write checked'),selected)
    assert.ok(root.innerHTML.includes(selected?'選択した権限で許可':'閲覧のみ許可'))
    assert.equal(root.innerHTML.includes('・管理権限'),mode==='manage')
    if(mode==='no-permission') return assert.match(root.innerHTML,/data-mcp-write disabled/)
    if(mode==='read') assert.doesNotMatch(root.innerHTML,/data-mcp-write/)
    else {
      checkbox.checked=mode!=='opt-out'
      checkbox.onchange()
      assert.equal(button.textContent,mode==='opt-out'?'閲覧のみ許可':'選択した権限で許可')
    }
    assert.match(root.innerHTML,/アクセスユーザー.*viewer@example.invalid/)
    assert.match(root.innerHTML,/data-mcp="approve" disabled/)
    select.onchange()
    assert.equal(button.disabled,false)
    await button.onclick()
    assert.deepEqual(calls[1].body,{request_id:'request',target_client_id:'client',approve:mode!=='deny',allow_write:['write','manage'].includes(mode)})
    if(mode==='opt-out') assert.doesNotMatch(root.innerHTML,/data-mcp-write checked/)
    assert.equal(redirected,'https://example.invalid/callback')
  })
}
