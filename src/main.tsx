import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App'
import './index.css'
import { watchInstall } from './lib/install'
import { unlockAudio } from './lib/sound'
import { blockPinchZoom, trackViewport } from './lib/viewport'
import { resumableRoom } from './store/room'

trackViewport()
blockPinchZoom()
watchInstall()

// iOS coupe l'audio après un appel ou une mise en veille : chaque geste le réveille.
for (const type of ['click', 'touchend', 'keydown']) {
  document.addEventListener(type, unlockAudio, { capture: true, passive: true })
}

// L'application vient d'être rouverte en pleine soirée : on retourne droit au salon.
const JUST_NOW = 15 * 60_000
const room = resumableRoom()
if (room && Date.now() - room.savedAt < JUST_NOW && ['', '#', '#/'].includes(location.hash)) {
  history.replaceState(null, '', '#/salon')
}

const root = document.getElementById('root')
if (!root) throw new Error('Élément #root introuvable')
createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
