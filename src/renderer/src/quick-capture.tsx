import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import './styles/globals.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QuickCaptureApp } from './views/QuickCaptureApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QuickCaptureApp />
  </StrictMode>
)
