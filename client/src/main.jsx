import { createRoot } from 'react-dom/client'

import { BrowserRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/app.css'
import './styles/auth.css'
import './styles/dashboard.css'
import './styles/incidents.css'
import './styles/layout.css'
import './styles/preferences.css'
import './styles/responsive.css'
import App from './App'
import { demoMode } from './services/api'

createRoot(document.getElementById('root')).render(<BrowserRouter basename={demoMode ? '/demo' : '/'}><App/></BrowserRouter>)
