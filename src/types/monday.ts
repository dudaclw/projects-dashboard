export interface MondayColumnValue {
  id: string
  text: string | null
  display_value?: string
}

export interface MondayUpdate {
  id: string
  text_body: string | null
  created_at: string
  creator: { name: string } | null
}

export interface MondayItem {
  id: string
  name: string
  updated_at: string
  updates: MondayUpdate[]
  column_values: MondayColumnValue[]
}

export interface PortfolioItemsResponse {
  items: MondayItem[]
  cursor: string | null
}
