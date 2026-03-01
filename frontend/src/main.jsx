import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import MobileApp from './MobileApp.jsx'

// Detect phone (≤ 480px wide or touch-primary device)
const isMobile = () => {
  const w = window.innerWidth
  const hasTouch = navigator.maxTouchPoints > 1
  return w <= 768 || (hasTouch && w <= 1024)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isMobile() ? <MobileApp /> : <App />}
  </StrictMode>,
)
