import type { SortOption } from '../../types/api'
import { SelectField } from '../ui/FormControls'

const LABELS: Record<SortOption, string> = {
  relevance: 'Best match',
  popular: 'Most popular',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  newest: 'Newest',
  title: 'Name A–Z',
}

interface SortControlProps {
  value: SortOption
  options: SortOption[]
  onChange: (value: SortOption) => void
}

export function SortControl({ value, options, onChange }: SortControlProps) {
  return (
    <SelectField
      label="Sort by"
      hideLabel
      className="w-48"
      value={value}
      onChange={(event) => onChange(event.target.value as SortOption)}
      options={options.map((option) => ({ value: option, label: LABELS[option] }))}
    />
  )
}
