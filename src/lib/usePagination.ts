import { useEffect, useMemo, useState } from 'react'

export interface PaginationState<T> {
  page: number
  setPage: (page: number) => void
  pageSize: number
  total: number
  totalPages: number
  from: number
  to: number
  items: T[]
}

/**
 * Client-side pagination. `resetKey` resets the page to 1 whenever filters/search change.
 */
export function usePagination<T>(items: T[], pageSize = 10, resetKey = ''): PaginationState<T> {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, totalPages)

  useEffect(() => {
    setPage(1)
  }, [resetKey])

  useEffect(() => {
    if (page !== current) setPage(current)
  }, [page, current])

  const paged = useMemo(() => {
    const start = (current - 1) * pageSize
    return items.slice(start, start + pageSize)
  }, [items, current, pageSize])

  return {
    page: current,
    setPage,
    pageSize,
    total: items.length,
    totalPages,
    from: items.length === 0 ? 0 : (current - 1) * pageSize + 1,
    to: Math.min(current * pageSize, items.length),
    items: paged,
  }
}
