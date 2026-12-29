import type * as React from 'react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon
} from 'lucide-react'
import { useThemeStore } from '@/store/useThemeStore'

const Toaster = ({ ...props }: ToasterProps): React.ReactElement => {
  const theme = useThemeStore((s) => s.theme)

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#5E6AD2]" />,
        info: <InfoIcon className="size-4 text-ink-secondary" />,
        warning: <TriangleAlertIcon className="size-4 text-[#F5A623]" />,
        error: <OctagonXIcon className="size-4 text-[#E5484D]" />,
        loading: <Loader2Icon className="size-4 animate-spin text-ink-secondary" />
      }}
      style={
        {
          '--normal-bg': 'var(--surface-elevated)',
          '--normal-text': 'var(--text-primary)',
          '--normal-border': 'var(--hairline-strong)',
          '--border-radius': '6px'
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            'bg-surface text-ink border border-hairline-strong text-[12.5px] shadow-sm',
          actionButton:
            'bg-[#5E6AD2] text-white hover:bg-[#5E6AD2]/90 text-[12px] font-medium px-2.5 py-1 rounded'
        }
      }}
      {...props}
    />
  )
}

export { Toaster }
