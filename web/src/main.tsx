import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@kfonts/nanum-square-round/index.css'
import '@fontsource/nunito/900.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
