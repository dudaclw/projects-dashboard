import { useQuery } from '@tanstack/react-query'
import { fetchGoLiveEvents } from '../lib/api'
import type { Project } from '../types/project'

/**
 * Busca os eventos de Go Live só quando `enabled` (o calendário está aberto)
 * — porta o "calEventos === null" lazy-fetch do original. staleTime infinito
 * replica o mesmo comportamento: uma vez buscado, não refaz sozinho (nem
 * quando o resto do dashboard atualiza), só se a página recarregar.
 */
export function useGoLiveEvents(ativos: Project[], enabled: boolean, onProgress?: (msg: string) => void) {
  return useQuery({
    queryKey: ['go-live-events'],
    queryFn: () => fetchGoLiveEvents(ativos, onProgress),
    enabled: enabled && ativos.length > 0,
    staleTime: Infinity,
  })
}
