import { useQuery } from '@tanstack/react-query'
import { fetchAllProjects } from '../lib/api'

export const PORTFOLIO_ITEMS_QUERY_KEY = ['portfolio-items'] as const

export function usePortfolioItems() {
  return useQuery({
    queryKey: PORTFOLIO_ITEMS_QUERY_KEY,
    queryFn: fetchAllProjects,
    staleTime: 5 * 60 * 1000,
  })
}
