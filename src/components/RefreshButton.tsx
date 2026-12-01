import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { PORTFOLIO_ITEMS_QUERY_KEY } from '../hooks/usePortfolioItems'

export function RefreshButton() {
  const queryClient = useQueryClient()
  const [isRefreshing, setIsRefreshing] = useState(false)

  async function handleClick() {
    setIsRefreshing(true)
    try {
      await queryClient.invalidateQueries({ queryKey: PORTFOLIO_ITEMS_QUERY_KEY })
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <button className="btn-refresh" onClick={handleClick} disabled={isRefreshing}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="1 4 1 10 7 10" />
        <path d="M3.51 15a9 9 0 1 0 .49-4.7" />
      </svg>
      {isRefreshing ? 'Buscando…' : 'Atualizar'}
    </button>
  )
}
