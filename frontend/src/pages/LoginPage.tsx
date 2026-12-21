import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { AuthCard } from '../components/auth/AuthCard'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/FormControls'
import { useAuth } from '../hooks/useAuth'
import { useFinishAuth } from '../hooks/useFinishAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { ApiError } from '../services/apiClient'

const DEMO = { email: 'demo@eneba.test', password: 'Demo12345!' } // test-only account, listed in the README

export function LoginPage() {
  usePageTitle('Sign in')
  const { login, status } = useAuth()
  const { finish, redirectState } = useFinishAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ApiError | Error | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated' && !submitting) return <Navigate to="/" replace />

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      await finish()
    } catch (err) {
      setError(err as Error)
      setSubmitting(false)
    }
  }

  const apiError = error instanceof ApiError ? error : null
  const emailError = apiError?.field('email')
  const generalError = error && !emailError && !apiError?.field('password') ? error.message : null

  return (
    <AuthCard
      title="Sign in"
      subtitle={
        <>
          New here?{' '}
          <Link to="/register" state={redirectState} className="font-bold text-cta hover:underline">
            Create an account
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
        <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={apiError?.field('password')}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 border border-dashed border-line p-3 text-xs text-muted">
        <p className="font-bold text-white">Demo account (test data only)</p>
        <p className="mt-1">
          {DEMO.email} / {DEMO.password}
        </p>
        <button
          type="button"
          className="mt-2 font-bold text-cta hover:underline"
          onClick={() => {
            setEmail(DEMO.email)
            setPassword(DEMO.password)
          }}
        >
          Fill in demo account
        </button>
      </div>
    </AuthCard>
  )
}
