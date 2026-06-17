import './index.css'

import { RouterProvider } from '@tanstack/react-router'
import React from 'react'
import ReactDOM from 'react-dom/client'

import { bootstrapMockAuthIfEnabled } from '@/shared/lib/auth/mockAuth'

import { AppProviders } from './app/providers'
import { router } from './app/router/router'

bootstrapMockAuthIfEnabled()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </React.StrictMode>,
)
