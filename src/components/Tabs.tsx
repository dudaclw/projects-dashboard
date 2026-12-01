import { useState, type ReactNode } from 'react'

export interface TabDef {
  id: string
  label: string
  content: ReactNode
}

interface TabsProps {
  tabs: TabDef[]
  defaultTabId?: string
}

/** Navegação por abas — substitui a rolagem única do dashboard original.
 * Só o conteúdo da aba ativa é renderizado, então trocar de aba não
 * mantém os hooks de dados das outras seções montados desnecessariamente. */
export function Tabs({ tabs, defaultTabId }: TabsProps) {
  const [activeId, setActiveId] = useState(defaultTabId ?? tabs[0]?.id)
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0]

  return (
    <div>
      <div className="tab-bar" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === activeId}
            className={`tab-btn${t.id === activeId ? ' active' : ''}`}
            onClick={() => setActiveId(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="tab-panel" role="tabpanel">
        {active?.content}
      </div>
    </div>
  )
}
