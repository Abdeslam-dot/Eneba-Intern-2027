import type { Banner, DataEnvelope, HomepageSection, ProductCard } from '../types/api'
import { apiGet } from './apiClient'

/** Which blocks to show and in what order (decided by the backend). */
export function getHomepageLayout(signal?: AbortSignal) {
  return apiGet<DataEnvelope<HomepageSection[]>>('/homepage', {}, signal)
}

type BlockMeta = { key: string; title: string | null }

export function getBanners(endpoint: string, signal?: AbortSignal) {
  return apiGet<DataEnvelope<Banner[], BlockMeta>>(endpoint, {}, signal)
}

export function getProductBlock(endpoint: string, signal?: AbortSignal) {
  return apiGet<DataEnvelope<ProductCard[], BlockMeta>>(endpoint, {}, signal)
}
