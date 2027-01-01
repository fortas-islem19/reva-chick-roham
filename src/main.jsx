import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/aref-ruqaa/arabic-700.css'
import '@fontsource/aref-ruqaa/latin-700.css'
import '@fontsource-variable/readex-pro/wght.css'
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
