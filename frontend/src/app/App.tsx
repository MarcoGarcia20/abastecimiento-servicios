import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { ThemeProvider } from './ThemeContext'
import { ToastProvider } from './ToastContext'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { RegistrarPage } from '@/features/registrar/RegistrarPage'
import { AutorizarPage } from '@/features/autorizar/AutorizarPage'
import { AtencionPage } from '@/features/atencion/AtencionPage'
import { FacturasPage } from '@/features/facturas/FacturasPage'
import { AnularPage } from '@/features/anular/AnularPage'
import { PdfPage } from '@/features/pdf/PdfPage'
import { GastosPage } from '@/features/gastos/GastosPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <BrowserRouter>
              <AppShell>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/registrar" element={<RegistrarPage />} />
                  <Route path="/autorizar" element={<AutorizarPage />} />
                  <Route path="/atencion" element={<AtencionPage />} />
                  <Route path="/facturas" element={<FacturasPage />} />
                  <Route path="/anular" element={<AnularPage />} />
                  <Route path="/pdf" element={<PdfPage />} />
                  <Route path="/gastos" element={<GastosPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            </BrowserRouter>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
