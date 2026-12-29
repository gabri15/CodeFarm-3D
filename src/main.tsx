import '@fontsource/iosevka-aile/400.css'
import '@fontsource/iosevka-aile/700.css'
import '@fontsource/iosevka/400.css'
import '@fontsource/iosevka/700.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './ui/tema.css'

createRoot(document.getElementById('root')!).render(<App />)
