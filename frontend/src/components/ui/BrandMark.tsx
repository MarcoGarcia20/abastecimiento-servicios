import { Fuel } from 'lucide-react'
import { cn } from '@/lib/formatters'

interface BrandMarkProps {
  compact?: boolean
  subtitle?: string
  inverted?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function BrandMark({
  compact = false,
  subtitle = 'Flota y Combustible',
  inverted = false,
  size = 'md',
  className,
}: BrandMarkProps) {
  const iconBox =
    size === 'sm' ? 'h-9 w-9 rounded-[11px]' : 'h-10 w-10 rounded-[13px]'

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 text-white shadow-[0_8px_20px_-4px_rgba(234,88,12,0.55)]',
          iconBox,
        )}
      >
        <Fuel className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>

      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'truncate font-bold tracking-tight',
              size === 'sm' ? 'text-[15px]' : 'text-[17px]',
              inverted ? 'text-white' : 'text-slate-900 dark:text-white',
            )}
          >
            Logística
            <span className={inverted ? 'text-orange-400' : 'text-orange-600 dark:text-orange-400'}>
              360
            </span>
          </div>
          {subtitle && (
            <div
              className={cn(
                'truncate text-[10px] font-semibold uppercase tracking-[0.12em]',
                inverted ? 'text-slate-400' : 'text-slate-400 dark:text-slate-500',
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
