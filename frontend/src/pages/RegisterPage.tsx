import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { AuthCard } from '../components/auth/AuthCard'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/FormControls'
import { useAuth } from '../hooks/useAuth'
import { useFinishAuth } from '../hooks/useFinishAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { ApiError } from '../services/apiClient'

/**
 * Validation lives on the server (RegisterRequest). The form shows the server's messages
 * next to each field, plus one instant client check (passwords match) for convenience.
 */
export function RegisterPage() {
  usePageTitle('Create account')
  const { register, status } = useAuth()
  const { finish, redirectState } = useFinishAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [error, setError] = useState<Error | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated' && !submitting) return <Navigate to="/" replace />

  const set = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: event.target.value }))

  const mismatch = form.password_confirmation !== '' && form.password !== form.password_confirmation

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (mismatch) return
    setSubmitting(true)
    setError(null)
    try {
      await register(form)
      await finish()
    } catch (err) {
      setError(err as Error)
      setSubmitting(false)
    }
  }

  const apiError = error instanceof ApiError ? error : null
  const generalError = error && (!apiError || Object.keys(apiError.fieldErrors).length === 0) ? error.message : null

  return (
    <AuthCard
      title="Create your account"
      subtitle={
        <>
          Already registered?{' '}
          <Link to="/login" state={redirectState} className="font-bold text-cta hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {generalError && (
          <p role="alert" className="border border-danger/50 bg-danger/10 px-3 py-2 text-sm">
            {generalError}
          </p>
        )}
        <TextField label="Name" autoComplete="name" value={form.name} onChange={set('name')} error={apiError?.field('name')} />
        <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={apiError?.field('email')} />
        <TextField
          label="Password (8+ characters, letters and numbers)"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          error={apiError?.field('password')}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={set('password_confirmation')}
          error={mismatch ? 'Passwords do not match.' : undefined}
        />
        <Button type="submit" className="w-full" disabled={submitting || mismatch}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthCard>
  )
}
