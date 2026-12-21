import { CatalogBrowser } from '../components/store/CatalogBrowser'
import { usePageTitle } from '../hooks/usePageTitle'

export function StorePage() {
  usePageTitle('Store')
  return <CatalogBrowser heading="Store" />
}
