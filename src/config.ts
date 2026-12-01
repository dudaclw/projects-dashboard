/**
 * Configuração do dashboard, lida das variáveis de ambiente do Vite.
 *
 * - `VITE_DATA_SOURCE`: `demo` (padrão) usa dados fictícios gerados no próprio
 *   navegador; `monday` lê os projetos de um board do monday.com pelo proxy local.
 * - `VITE_PROXY_URL`: endereço do proxy (`monday-proxy/`), só no modo `monday`.
 * - `VITE_MONDAY_ITEM_URL`: modelo de link para abrir um item no monday, com
 *   `{id}` no lugar do id do item. Vazio = cartões e calendário sem link.
 */
export type DataSource = 'demo' | 'monday'

export const DATA_SOURCE: DataSource = import.meta.env.VITE_DATA_SOURCE === 'monday' ? 'monday' : 'demo'

export const PROXY_URL: string = import.meta.env.VITE_PROXY_URL || 'http://localhost:8787'

const MONDAY_ITEM_URL: string = import.meta.env.VITE_MONDAY_ITEM_URL || ''

/** Link para o item no monday, ou `undefined` quando não há modelo configurado. */
export function itemUrl(id: string): string | undefined {
  return MONDAY_ITEM_URL ? MONDAY_ITEM_URL.replace('{id}', encodeURIComponent(id)) : undefined
}
