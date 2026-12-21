import { useLocation, useNavigate } from 'react-router'
import { readAuthRedirect } from '../utils/authRedirect'
import { useCart } from './useCart'

/**
 * After a successful login/registration: add the offer the guest wanted (if any) and go to
 * the cart, otherwise return to the page they came from.
 */
export function useFinishAuth() {
  const location = useLocation()
  const navigate = useNavigate()
  const { addItem } = useCart()
  const redirect = readAuthRedirect(location.state)

  const finish = async () => {
    if (redirect.addOfferId) {
      try {
        await addItem(redirect.addOfferId)
        navigate('/cart', { replace: true, state: { notice: 'Item added to your cart.' } })
      } catch (error) {
        // e.g. the last key was sold meanwhile: go back to the product and say why.
        navigate(redirect.from ?? '/cart', { replace: true, state: { notice: (error as Error).message } })
      }
      return
    }
    navigate(redirect.from ?? '/', { replace: true })
  }

  return { finish, redirectState: location.state as unknown }
}
