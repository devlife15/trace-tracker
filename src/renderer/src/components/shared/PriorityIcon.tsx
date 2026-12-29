import type * as React from 'react'
import type { TaskPriority } from '@shared/types'
import { cn } from '@/lib/utils'

interface PriorityIconProps {
  priority: TaskPriority
  className?: string
}

export function PriorityIcon({ priority, className }: PriorityIconProps): React.ReactElement {
  const base = cn('size-3.5 shrink-0 text-ink', className)

  switch (priority) {
    case 1: // Urgent
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Urgent priority">
          <rect x="2" y="2" width="12" height="12" rx="2.5" fill="#E5484D" />
          <path d="M8 4.8V8.8" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="11.2" r="0.9" fill="#FFFFFF" />
        </svg>
      )
    case 2: // High
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="High priority">
          <rect x="2" y="9.5" width="2.4" height="4.5" rx="0.7" fill="#F76B15" />
          <rect x="6.8" y="6.2" width="2.4" height="7.8" rx="0.7" fill="#F76B15" />
          <rect x="11.6" y="2.8" width="2.4" height="11.2" rx="0.7" fill="#F76B15" />
        </svg>
      )
    case 3: // Medium
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Medium priority">
          <rect x="2" y="9.5" width="2.4" height="4.5" rx="0.7" fill="var(--text-secondary)" />
          <rect x="6.8" y="6.2" width="2.4" height="7.8" rx="0.7" fill="var(--text-secondary)" />
          <rect x="11.6" y="2.8" width="2.4" height="11.2" rx="0.7" fill="currentColor" opacity="0.16" />
        </svg>
      )
    case 4: // Low
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Low priority">
          <rect x="2" y="9.5" width="2.4" height="4.5" rx="0.7" fill="var(--text-secondary)" />
          <rect x="6.8" y="6.2" width="2.4" height="7.8" rx="0.7" fill="currentColor" opacity="0.16" />
          <rect x="11.6" y="2.8" width="2.4" height="11.2" rx="0.7" fill="currentColor" opacity="0.16" />
        </svg>
      )
    default: // None
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="No priority">
          <rect x="2.2" y="7.3" width="2.6" height="1.4" rx="0.6" fill="var(--text-muted)" />
          <rect x="6.7" y="7.3" width="2.6" height="1.4" rx="0.6" fill="var(--text-muted)" />
          <rect x="11.2" y="7.3" width="2.6" height="1.4" rx="0.6" fill="var(--text-muted)" />
        </svg>
      )
  }
}

export function getPriorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case 1:
      return 'Urgent'
    case 2:
      return 'High'
    case 3:
      return 'Medium'
    case 4:
      return 'Low'
    default:
      return 'No priority'
  }
}
