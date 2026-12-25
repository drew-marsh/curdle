import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { prepareSolver } from './solver-client'

// start building hurdle's pattern table now, while the player makes their first
// guess. curdle doesn't need it
if (import.meta.env.VITE_STRATEGY === 'hurdle') prepareSolver()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
