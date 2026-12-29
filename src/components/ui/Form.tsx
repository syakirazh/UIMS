import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/helpers'

export interface FieldProps {
  label?: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({ label, htmlFor, hint, error, required, children, className }: FieldProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="text-red-500" aria-hidden="true"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${htmlFor}-note`} className="mt-1 text-xs font-medium text-red-600">{error}</p>
      ) : (
        hint && <p id={`${htmlFor}-note`} className="field-hint">{hint}</p>
      )}
    </div>
  )
}

const a11y = (inputId: string, { hint, error, required }: { hint?: string; error?: string; required?: boolean }) => ({
  id: inputId,
  'aria-required': required || undefined,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error || hint ? `${inputId}-note` : undefined,
})

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
}

export function TextInput({ label, hint, error, required, id, className, type, ...rest }: TextInputProps) {
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  const autoId = useId()
  const inputId = id || rest.name || autoId
  return (
    <Field label={label} htmlFor={inputId} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        <input
          {...a11y(inputId, { hint, error, required })}
          type={isPassword && shown ? 'text' : type}
          className={cn('input', isPassword && 'pr-11', error && 'border-red-400 focus:border-red-500 focus:ring-red-500/15')}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-slate-500 hover:text-ink cursor-pointer"
          >
            {shown ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </Field>
  )
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string
}

export function TextArea({ label, hint, error, required, id, rows = 4, className, ...rest }: TextAreaProps) {
  const autoId = useId()
  const inputId = id || rest.name || autoId
  return (
    <Field label={label} htmlFor={inputId} hint={hint} error={error} required={required} className={className}>
      <textarea
        {...a11y(inputId, { hint, error, required })}
        rows={rows}
        className={cn('input resize-y', error && 'border-red-400 focus:border-red-500 focus:ring-red-500/15')}
        {...rest}
      />
    </Field>
  )
}

export type SelectOption = string | { value: string; label: string }

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: string
  error?: string
  options?: SelectOption[]
  placeholder?: string
}

export function SelectInput({ label, hint, error, required, id, options = [], placeholder, className, ...rest }: SelectInputProps) {
  const autoId = useId()
  const inputId = id || rest.name || autoId
  return (
    <Field label={label} htmlFor={inputId} hint={hint} error={error} required={required} className={className}>
      <select {...a11y(inputId, { hint, error, required })} className={cn('input cursor-pointer pr-9', error && 'border-red-400')} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const value = typeof o === 'string' ? o : o.value
          const text = typeof o === 'string' ? o : o.label
          return (
            <option key={value} value={value}>
              {text}
            </option>
          )
        })}
      </select>
    </Field>
  )
}
