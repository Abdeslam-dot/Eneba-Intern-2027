import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { getAuthToken } from '../services/apiClient'
import { demoUser, makeCart, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

const loginOk = { data: { user: demoUser, token: 'new-token' } }

describe('LoginPage', () => {
  it('shows the server error next to the email field', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(mockApi({ 'POST /login': { status: 422, body: { message: 'x', errors: { email: ['These credentials do not match our records.'] } } } }).fetchMock),
    )
    renderApp({ initialEntry: '/login', routes: { '/login': <LoginPage /> } })

    await userEvent.type(screen.getByLabelText('Email'), 'demo@eneba.test')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('These credentials do not match our records.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(getAuthToken()).toBeNull()
  })

  it('signs in, stores the token and returns to the page the user came from', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ 'POST /login': loginOk, 'GET /cart': { data: makeCart() } }).fetchMock))
    renderApp({ initialEntry: { pathname: '/login', state: { from: '/store?sort=newest' } }, routes: { '/login': <LoginPage /> } })

    await userEvent.click(screen.getByRole('button', { name: 'Fill in demo account' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByTestId('url')).toHaveTextContent('/store?sort=newest')
    expect(getAuthToken()).toBe('new-token')
  })

  it('adds the offer chosen as a guest right after signing in, then opens the cart', async () => {
    const api = mockApi({ 'POST /login': loginOk, 'GET /cart': { data: makeCart() }, 'POST /cart/items': { status: 201, body: { data: makeCart([{}]) } } })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({
      initialEntry: { pathname: '/login', state: { from: '/product/elden-ring-steam-global', addOfferId: 7 } },
      routes: { '/login': <LoginPage /> },
    })

    await userEvent.click(screen.getByRole('button', { name: 'Fill in demo account' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByTestId('url')).toHaveTextContent('/cart')
    expect(api.requests.find((r) => r.method === 'POST' && r.path === '/cart/items')?.body).toEqual({ offer_id: 7, quantity: 1 })
  })

  it('ignores redirect targets that point to another website', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ 'POST /login': loginOk, 'GET /cart': { data: makeCart() } }).fetchMock))
    renderApp({ initialEntry: { pathname: '/login', state: { from: '//evil.example' } }, routes: { '/login': <LoginPage /> } })

    await userEvent.click(screen.getByRole('button', { name: 'Fill in demo account' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByTestId('url')).toHaveTextContent(/^\/$/)
  })
})

describe('RegisterPage', () => {
  it('blocks submit when passwords differ and shows server field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(mockApi({ 'POST /register': { status: 422, body: { message: 'x', errors: { email: ['The email has already been taken.'] } } } }).fetchMock),
    )
    renderApp({ initialEntry: '/register', routes: { '/register': <RegisterPage /> } })

    await userEvent.type(screen.getByLabelText('Name'), 'Ada')
    await userEvent.type(screen.getByLabelText('Email'), 'taken@example.test')
    await userEvent.type(screen.getByLabelText(/^Password/), 'secret123')
    await userEvent.type(screen.getByLabelText('Confirm password'), 'secret124')
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled()

    await userEvent.clear(screen.getByLabelText('Confirm password'))
    await userEvent.type(screen.getByLabelText('Confirm password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('The email has already been taken.')).toBeInTheDocument()
  })
})
