import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { ThemeProvider } from './ThemeContext'
import { ToastProvider } from './ToastContext'
import { AuthProvider } from './AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { RequireAuth, RequireRole } from '@/components/routing/RouteGuards'
import { LandingPage } from '@/features/landing/LandingPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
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

function ProtectedWorkspaceLayout() {
  return (
    <RequireAuth>
      <AppShell>
        <Outlet />
      </AppShell>
    </RequireAuth>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />

                  {/* Protected Workspace Routes */}
                  <Route element={<ProtectedWorkspaceLayout />}>
                    <Route path="/panel" element={<DashboardPage />} />
                    <Route
                      path="/registrar"
                      element={
                        <RequireRole moduleId="registrar">
                          <RegistrarPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/autorizar"
                      element={
                        <RequireRole moduleId="autorizar">
                          <AutorizarPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/atencion"
                      element={
                        <RequireRole moduleId="atencion">
                          <AtencionPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/facturas"
                      element={
                        <RequireRole moduleId="facturas">
                          <FacturasPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/anular"
                      element={
                        <RequireRole moduleId="anular">
                          <AnularPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/pdf"
                      element={
                        <RequireRole moduleId="pdf">
                          <PdfPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/gastos"
                      element={
                        <RequireRole moduleId="gastos">
                          <GastosPage />
                        </RequireRole>
                      }
                    />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

export default App
