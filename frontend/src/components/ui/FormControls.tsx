import { useId, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react'

const fieldClasses =
  'w-full border border-line bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-faint focus:border-cta focus:outline-none'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hideLabel?: boolean }

/** Labelled input that shows a validation error under the field (used by forms in Phase 4 too). */
export function TextField({ label, error, hideLabel = false, className = '', ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-xs font-bold text-muted'}>
        {label}
      </label>
      <input
        id={id}
        className={`${fieldClasses} ${error ? 'border-danger' : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: { value: string; label: string }[]
  hideLabel?: boolean
}

export function SelectField({ label, options, hideLabel = false, className = '', ...props }: SelectFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-xs font-bold text-muted'}>
        {label}
      </label>
      <select id={id} className={fieldClasses} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
