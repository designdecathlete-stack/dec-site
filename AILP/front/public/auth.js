const SUPABASE_URL = 'https://mgawpujvandftyslmnxf.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_2DsoZRHEzJl14DFSCxHslQ_4gjQvigo'
const APP_ALLOWED_ROLES = ['admin', 'lp_dashboard']

const authGate = document.getElementById('authGate')
const appRoot = document.getElementById('appRoot')
const authMessage = document.getElementById('authMessage')
const authStatus = document.getElementById('authStatus')
const googleLoginButton = document.getElementById('googleLoginButton')
const logoutButton = document.getElementById('logoutButton')

// Keep the request in this tab across the Google redirect only.
const consentKey = 'ailp-mcp-request'
const incoming = new URLSearchParams(location.search).get('mcp_request')
const returning = location.hash === '#mcp-consent' || /[?#&](access_token|code|error)=/.test(location.href)
const consentId = incoming ?? (returning ? sessionStorage.getItem(consentKey) : null)
let consentUser = null
if (consentId !== null) {
  sessionStorage.setItem(consentKey, consentId)
  document.title = 'AIとの接続 | AILP'
  authGate.classList.add('mcp-login')
  authGate.querySelector('h1').textContent = 'AILP と AI の接続'
  authMessage.insertAdjacentHTML('beforebegin', '<main id="mcpConsent">接続に使うアカウントでログインしてください。</main>')
  if (incoming !== null) history.replaceState(null, '', location.pathname + '#mcp-consent')
} else {
  sessionStorage.removeItem(consentKey)
}

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

let appLoaded = false

function displayNameForUser(user) {
  return user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'AILP User'
}

function avatarLetterForUser(user) {
  const source = String(displayNameForUser(user) || '').trim()
  return (source || 'A').slice(0, 1).toUpperCase()
}

function setStatus(message, isError = false) {
  authStatus.textContent = message ?? ''
  authStatus.classList.toggle('error', isError)
}

async function getUserRoles(userId) {
  const { data, error } = await supabaseClient
    .from('user_roles')
    .select('role, client_id')
    .eq('user_id', userId)

  if (error) {
    throw error
  }

  return Array.isArray(data) ? data : []
}

function updateAuthContext(user, roles) {
  const normalizedRoles = Array.isArray(roles) ? roles : []
  window.AILP_AUTH_CONTEXT = {
    user,
    roles: normalizedRoles,
    isAdmin: normalizedRoles.some((item) => item.role === 'admin'),
    supabase: supabaseClient,
  }
}

function hasAppAccess(roles) {
  return roles.some((item) => APP_ALLOWED_ROLES.includes(item.role))
}

async function loadApp(user) {
  if (!appLoaded) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = './public/app.js'
      script.onload = resolve
      script.onerror = reject
      document.body.appendChild(script)
    })
    appLoaded = true
  }

  const sideBottom = document.querySelector('.side-bottom strong')
  const sideBottomSub = document.querySelector('.side-bottom small')
  const topbarAvatar = document.querySelector('.avatar')
  const sideAvatar = document.querySelector('.team-icon')
  const displayName = displayNameForUser(user)
  const avatarLetter = avatarLetterForUser(user)

  if (sideBottom) {
    sideBottom.textContent = displayName
  }

  if (sideBottomSub) {
    sideBottomSub.textContent = user.email || ''
  }

  if (topbarAvatar) {
    topbarAvatar.textContent = avatarLetter
  }

  if (sideAvatar) {
    sideAvatar.textContent = avatarLetter
  }
}

async function showAuthorizedApp(user) {
  if (consentId !== null) {
    if (consentUser === user.id) return
    consentUser = user.id
    googleLoginButton.hidden = true
    logoutButton.hidden = false
    logoutButton.textContent = 'アカウントを切り替える'
    history.replaceState(null, '', location.pathname + '#mcp-consent')
    const root = document.createElement('div')
    document.getElementById('mcpConsent').replaceChildren(root)
    root.textContent = '接続要求を確認しています…'
    const { mount } = await import('./mcp.js')
    if (consentUser === user.id) await mount(root, { supabase: supabaseClient, requestId: consentId, user })
    return
  }
  authGate.hidden = true
  appRoot.hidden = false
  logoutButton.hidden = false
  googleLoginButton.hidden = true
  await loadApp(user)
}

async function showUnauthorizedState() {
  appRoot.hidden = true
  authGate.hidden = false
  googleLoginButton.hidden = true
  logoutButton.hidden = false
  authMessage.hidden = true
  setStatus('権限未付与のため、管理画面は表示していません。', true)
}

async function signOut() {
  await supabaseClient.auth.signOut()
  appRoot.hidden = true
  authGate.hidden = false
  googleLoginButton.hidden = false
  logoutButton.hidden = true
  authMessage.hidden = true
  setStatus('ログアウトしました。')
}

let refreshVersion = 0
async function refreshSession() {
  const version = ++refreshVersion
  setStatus('ログイン状態を確認しています。')

  const { data, error } = await supabaseClient.auth.getSession()
  if (version !== refreshVersion) return

  if (error) {
    setStatus('ログイン状態の確認に失敗しました。', true)
    return
  }

  const session = data.session

  if (!session?.user) {
    if (consentId !== null) {
      consentUser = null
      document.getElementById('mcpConsent').textContent = '接続に使うアカウントでログインしてください。'
    }
    window.AILP_AUTH_CONTEXT = null
    authGate.hidden = false
    appRoot.hidden = true
    googleLoginButton.hidden = false
    logoutButton.hidden = true
    setStatus('')
    return
  }

  try {
    const roles = await getUserRoles(session.user.id)
    if (version !== refreshVersion) return
    const allowed = hasAppAccess(roles)
    if (consentId !== null && !allowed) {
      consentUser = null
      document.getElementById('mcpConsent').replaceChildren()
    }
    updateAuthContext(session.user, roles)

    if (!allowed) {
      await showUnauthorizedState()
      return
    }

    setStatus('')
    await showAuthorizedApp(session.user)
  } catch (sessionError) {
    if (version !== refreshVersion) return
    if (consentId !== null) {
      consentUser = null
      document.getElementById('mcpConsent').replaceChildren()
    }
    console.error(sessionError)
    setStatus('権限確認に失敗しました。しばらくしてから再試行してください。', true)
  }
}

googleLoginButton?.addEventListener('click', async () => {
  setStatus('Googleログインへ移動します。')

  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + window.location.pathname,
    },
  })

  if (error) {
    setStatus('Googleログインの開始に失敗しました。', true)
  }
})

logoutButton?.addEventListener('click', async () => {
  await signOut()
})

supabaseClient.auth.onAuthStateChange(() => {
  queueMicrotask(() => {
    refreshSession()
  })
})

refreshSession()
