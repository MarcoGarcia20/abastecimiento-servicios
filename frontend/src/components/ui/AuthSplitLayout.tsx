import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'

interface AuthSplitLayoutProps {
  badge: string
  headline: string
  description: string
  highlights: string[]
  sideFooter?: ReactNode
  children: ReactNode
}

export function AuthSplitLayout({
  badge,
  headline,
  description,
  highlights,
  sideFooter,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-md transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#14171F]/85 dark:text-slate-200 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Centered Split Card */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 pb-10 pt-2 sm:px-6">
        <div className="grid w-full overflow-hidden rounded-[26px] border border-slate-200/80 bg-white/90 shadow-[0_24px_60px_-18px_rgba(20,21,25,0.18)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/90 lg:grid-cols-12">
          {/* Left Brand / Energy Panel */}
          <aside className="energy-surface relative hidden flex-col justify-between overflow-hidden p-8 text-white lg:col-span-5 lg:flex xl:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-amber-500/15 blur-3xl" />

            <div className="relative z-10">
              <BrandMark inverted subtitle="Control de Abastecimiento" />

              <span className="mt-8 inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {badge}
              </span>

              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
                {headline}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{description}</p>

              <ul className="mt-7 space-y-3">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {sideFooter && (
              <div className="relative z-10 mt-8 border-t border-white/10 pt-5">{sideFooter}</div>
            )}
          </aside>

          {/* Right Form Container */}
          <section className="p-6 sm:p-8 lg:col-span-7 xl:p-10">
            <div className="mb-6 lg:hidden">
              <BrandMark size="sm" subtitle="Control de Abastecimiento" />
            </div>
            {children}
          </section>
        </div>
      </main>
    </div>
  )
}
