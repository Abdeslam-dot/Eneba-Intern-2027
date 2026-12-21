import { useState, type FormEvent, type ReactNode } from 'react'
import type { Filters } from '../../types/api'
import { clearFilters, countActiveFilters, readList, setParam, toggleListValue, type ListKey } from '../../utils/storeParams'
import { Button } from '../ui/Button'
import { TextField } from '../ui/FormControls'

interface FilterSidebarProps {
  filters: Filters
  params: URLSearchParams
  onChange: (next: URLSearchParams) => void
}

/**
 * Filter options come from GET /api/filters (nothing hardcoded). Every change produces new
 * URL params; the page re-fetches products from the backend, which does the actual filtering.
 */
export function FilterSidebar({ filters, params, onChange }: FilterSidebarProps) {
  const active = countActiveFilters(params)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">Filters</h2>
        {active > 0 && (
          <button type="button" onClick={() => onChange(clearFilters(params))} className="text-xs font-bold text-cta hover:underline">
            Clear all ({active})
          </button>
        )}
      </div>

      <CheckboxGroup
        title="Platform"
        paramKey="platform"
        options={filters.platforms.map((p) => ({ value: p.slug, label: p.name, count: p.products_count }))}
        params={params}
        onChange={onChange}
      />
      <CheckboxGroup
        title="Region"
        paramKey="region"
        options={filters.regions.map((r) => ({ value: r.code, label: r.name, count: r.products_count }))}
        params={params}
        onChange={onChange}
      />
      <PriceRange
        key={`${params.get('min_price') ?? ''}-${params.get('max_price') ?? ''}` /* reset inputs when the URL changes */}
        params={params}
        onChange={onChange}
        bounds={filters.price}
      />
      <CheckboxGroup
        title="Category"
        paramKey="category"
        options={filters.categories.map((c) => ({ value: c.slug, label: c.name, count: c.products_count }))}
        params={params}
        onChange={onChange}
      />

      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          className="size-4 accent-cta"
          checked={params.get('in_stock') === '1'}
          onChange={(event) => onChange(setParam(params, 'in_stock', event.target.checked ? '1' : null))}
        />
        In stock only
      </label>
    </div>
  )
}

function Fieldset({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-extrabold tracking-wider text-faint uppercase">{title}</legend>
      {children}
    </fieldset>
  )
}

interface CheckboxGroupProps {
  title: string
  paramKey: ListKey
  options: { value: string; label: string; count: number }[]
  params: URLSearchParams
  onChange: (next: URLSearchParams) => void
}

function CheckboxGroup({ title, paramKey, options, params, onChange }: CheckboxGroupProps) {
  const selected = readList(params, paramKey)

  return (
    <Fieldset title={title}>
      <ul className="space-y-1.5">
        {options.map((option) => (
          <li key={option.value}>
            <label className="flex cursor-pointer items-center gap-2 text-sm hover:text-white">
              <input
                type="checkbox"
                className="size-4 accent-cta"
                checked={selected.includes(option.value)}
                onChange={() => onChange(toggleListValue(params, paramKey, option.value))}
              />
              <span className="flex-1">{option.label}</span>
              <span className="text-xs text-faint">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </Fieldset>
  )
}

interface PriceRangeProps {
  params: URLSearchParams
  onChange: (next: URLSearchParams) => void
  bounds: Filters['price']
}

/** Min/max inputs applied together on submit, so we don't fire a request per keystroke. */
function PriceRange({ params, onChange, bounds }: PriceRangeProps) {
  const [min, setMin] = useState(params.get('min_price') ?? '')
  const [max, setMax] = useState(params.get('max_price') ?? '')
  const invalid = min !== '' && max !== '' && Number(max) < Number(min)

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (invalid) return
    onChange(setParam(setParam(params, 'min_price', min || null), 'max_price', max || null))
  }

  return (
    <Fieldset title="Price (€)">
      <form onSubmit={onSubmit} className="space-y-2" noValidate>
        <div className="flex gap-2">
          <TextField
            label="Minimum price"
            hideLabel
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder={bounds.min ? `Min ${Math.floor(Number(bounds.min))}` : 'Min'}
            value={min}
            onChange={(event) => setMin(event.target.value)}
          />
          <TextField
            label="Maximum price"
            hideLabel
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder={bounds.max ? `Max ${Math.ceil(Number(bounds.max))}` : 'Max'}
            value={max}
            onChange={(event) => setMax(event.target.value)}
          />
        </div>
        {invalid && <p className="text-xs text-danger">Max must be at least min.</p>}
        <Button type="submit" variant="outline" className="w-full py-1.5" disabled={invalid}>
          Apply price
        </Button>
      </form>
    </Fieldset>
  )
}
