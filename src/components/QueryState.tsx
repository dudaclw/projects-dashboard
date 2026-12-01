interface QueryStateProps {
  isLoading: boolean
  error: unknown
  loadingLabel?: string
  errorLabel?: string
}

/**
 * Estado de carregamento/erro de uma seção — cada card busca seus próprios
 * dados via TanStack Query (o mesmo cache, deduplicado), então um erro numa
 * seção nunca derruba as outras. Formaliza o padrão que já era repetido
 * quase idêntico em cada card desde a Fase 2.
 */
export function QueryState({ isLoading, error, loadingLabel = 'Carregando…', errorLabel = 'Erro' }: QueryStateProps) {
  if (isLoading) return <p className="kpi-status">{loadingLabel}</p>
  if (error) return (
    <p className="kpi-status kpi-status-error">
      {errorLabel}: {(error as Error).message}
    </p>
  )
  return null
}
