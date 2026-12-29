export const POSITION_STEP = 1024

export function getInsertPosition(prev?: number | null, next?: number | null): number {
  const hasPrev = typeof prev === 'number' && Number.isFinite(prev)
  const hasNext = typeof next === 'number' && Number.isFinite(next)

  if (!hasPrev && !hasNext) return POSITION_STEP
  if (!hasPrev && hasNext) return (next as number) / 2
  if (hasPrev && !hasNext) return (prev as number) + POSITION_STEP
  return ((prev as number) + (next as number)) / 2
}

export function getAppendPosition(items: { position: number }[]): number {
  if (items.length === 0) return POSITION_STEP
  let max = items[0].position
  for (let i = 1; i < items.length; i++) {
    if (items[i].position > max) max = items[i].position
  }
  return max + POSITION_STEP
}
