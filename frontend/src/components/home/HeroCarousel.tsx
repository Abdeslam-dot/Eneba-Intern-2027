import { useEffect, useState } from 'react'
import { useApi } from '../../hooks/useApi'
import { getBanners } from '../../services/homepage'
import { ButtonLink } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'

const ROTATE_MS = 6000

/** Hero block: banners from GET /api/homepage/hero, rotating automatically. */
export function HeroCarousel({ endpoint }: { endpoint: string }) {
  const { data, error, reload } = useApi(endpoint, (signal) => getBanners(endpoint, signal))
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const banners = data?.data ?? []

  useEffect(() => {
    if (banners.length < 2 || paused) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % banners.length), ROTATE_MS)
    return () => clearInterval(timer)
  }, [banners.length, paused])

  if (error) return <ErrorMessage error={error} onRetry={reload} title="Could not load featured offers" />
  if (!data) return <div className="min-h-64 w-full animate-pulse bg-surface sm:aspect-[3/1] sm:min-h-0" aria-label="Loading featured offers" />
  if (banners.length === 0) return null

  const banner = banners[index % banners.length]

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        key={banner.id}
        className="relative flex min-h-64 items-center bg-cover bg-center px-6 pb-10 sm:aspect-[3/1] sm:min-h-0 sm:px-12 sm:pb-0"
        style={{ backgroundImage: `url(${banner.image_url})` }}
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${banners.length}`}
      >
        <div className="max-w-lg">
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">{banner.title}</h2>
          {banner.subtitle && <p className="mt-3 text-sm text-white/85 sm:text-base">{banner.subtitle}</p>}
          <ButtonLink to={banner.cta.url} className="mt-6">
            {banner.cta.label}
          </ButtonLink>
        </div>
      </div>

      {banners.length > 1 && (
        <div className="absolute bottom-4 left-6 flex gap-2 sm:left-12">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show slide ${i + 1}: ${b.title}`}
              aria-current={i === index}
              className={`h-1.5 transition-all ${i === index ? 'w-8 bg-cta' : 'w-4 bg-white/50 hover:bg-white'}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
