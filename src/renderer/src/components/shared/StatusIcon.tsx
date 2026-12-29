import type * as React from 'react'
import type { TaskStatus } from '@shared/types'
import { cn } from '@/lib/utils'

interface StatusIconProps {
  status: TaskStatus
  className?: string
}

export function StatusIcon({ status, className }: StatusIconProps): React.ReactElement {
  const base = cn('size-3.5 shrink-0', className)

  switch (status) {
    case 'backlog':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Backlog">
          <circle
            cx="8"
            cy="8"
            r="6"
            stroke="var(--text-muted)"
            strokeWidth="1.5"
            strokeDasharray="2.2 2.2"
          />
        </svg>
      )
    case 'todo':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Todo">
          <circle cx="8" cy="8" r="6" stroke="var(--text-secondary)" strokeWidth="1.5" />
        </svg>
      )
    case 'in_progress':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="In Progress">
          <circle cx="8" cy="8" r="6" stroke="#F5A623" strokeWidth="1.5" />
          <path d="M8 2 A6 6 0 0 1 8 14 Z" fill="#F5A623" />
        </svg>
      )
    case 'done':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Done">
          <circle cx="8" cy="8" r="6.5" fill="#5E6AD2" />
          <path
            d="M5.2 8.2L7.1 10.1L10.9 6.1"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'canceled':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base} aria-label="Canceled">
          <circle cx="8" cy="8" r="6" stroke="var(--text-muted)" strokeWidth="1.5" />
          <path
            d="M5.6 5.6L10.4 10.4M10.4 5.6L5.6 10.4"
            stroke="var(--text-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      )
  }
}

export function getStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'backlog':
      return 'Backlog'
    case 'todo':
      return 'Todo'
    case 'in_progress':
      return 'In Progress'
    case 'done':
      return 'Done'
    case 'canceled':
      return 'Canceled'
  }
}
