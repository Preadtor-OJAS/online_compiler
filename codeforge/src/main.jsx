import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import CodeForge from './CodeForge'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CodeForge />
  </StrictMode>
)