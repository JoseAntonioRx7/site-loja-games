import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import './styles/tokens.css'
import './styles/base.css'

const App = lazy(() => import('./App'))
const RenderStudio = lazy(() => import('./render/RenderStudio'))

// ?render=… abre o estúdio de captura usado por scripts/capture-posters.mjs
const isRender = new URLSearchParams(window.location.search).has('render')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>{isRender ? <RenderStudio /> : <App />}</Suspense>
  </StrictMode>,
)
