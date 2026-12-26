import {createClient} from '@supabase/supabase-js'
import {createHandler} from './handler.js'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
Deno.serve(createHandler(db))
