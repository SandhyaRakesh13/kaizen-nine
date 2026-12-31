import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { requestPersistentStorage } from './db'
import { captureInstallPrompt } from './lib/install'
import { startAutoSync } from './lib/sync'
import './index.css'

captureInstallPrompt()
void requestPersistentStorage()
startAutoSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
