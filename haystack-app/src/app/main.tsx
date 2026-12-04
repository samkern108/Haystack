import '../pages/styles/root.css'
import '../pages/styles/colors.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import App from './App.tsx'
import { getOrCreateProfileId } from '../storage/storage'

const profileId = getOrCreateProfileId()

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/avatar-sw.js");
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App profileId={profileId} />
    </BrowserRouter>
  </StrictMode>
)