import { salesArtifact } from './destination'

const mode = import.meta.env.VITE_WORKSPACE_MODE
if (mode === 'demo' || (!mode && import.meta.env.DEV)) {
  await import('./dashboard')
  document.body.hidden = false
} else {
  window.location.replace(salesArtifact)
}
