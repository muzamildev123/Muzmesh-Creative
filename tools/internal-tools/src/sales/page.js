import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import './sales.css'
import { client, demo } from './storage'

const form = document.querySelector('#salesSignIn')
const notice = document.querySelector('#salesAccessStatus')
const sales = document.querySelector('.sales-main')
const headerActions = document.querySelector('#salesActions')
const signOut = document.querySelector('#salesSignOut')
const accessCode = document.querySelector('#salesAccessCode')
const teamEmail = 'sales-access@muzmesh.invalid'
let dashboard

async function showDashboard() {
  dashboard ??= await import('./dashboard')
  await dashboard.refresh()
  form.hidden = true
  sales.hidden = false
  headerActions.hidden = false
}

function showSignIn(message = '') {
  dashboard?.clear()
  sales.hidden = true
  headerActions.hidden = true
  form.hidden = false
  notice.textContent = message
}

if (demo) {
  await showDashboard()
} else if (!client) {
  form.hidden = false
  form.querySelector('button').disabled = true
  notice.textContent = 'Sales Prospects is unavailable.'
} else {
  signOut.hidden = false
  try {
    const { data } = await client.auth.getSession()
    if (data.session) await showDashboard()
    else showSignIn()
  } catch {
    showSignIn('Could not reconnect to Sales Prospects. Sign in to try again.')
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const button = form.querySelector('button')
    button.disabled = true
    notice.textContent = 'Signing in…'
    try {
      const { error } = await client.auth.signInWithPassword({ email: teamEmail, password: accessCode.value.trim() })
      if (error) {
        notice.textContent = 'Sign-in failed. Check your Sales access code and try again.'
        return
      }
      accessCode.value = ''
      notice.textContent = ''
      await showDashboard()
    } catch {
      notice.textContent = 'Could not connect to Sales Prospects. Try again.'
    } finally {
      button.disabled = false
    }
  })

  signOut.addEventListener('click', async () => {
    showSignIn('Signing out…')
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) {
      // A failed network request must still end the browser's session.
      sessionStorage.removeItem('muzmesh-sales-session')
      window.location.reload()
      return
    }
    showSignIn('Signed out.')
  })

  client.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') showSignIn()
  })
}

document.body.hidden = false
