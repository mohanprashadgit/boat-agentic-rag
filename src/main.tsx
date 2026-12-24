import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrandIntro } from './BrandIntro'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrandIntro><App /></BrandIntro>
  </StrictMode>,
)
