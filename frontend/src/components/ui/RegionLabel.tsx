import type { RegionRef } from '../../types/api'
import { regionColorClass } from '../../utils/format'

export function RegionLabel({ region }: { region: RegionRef }) {
  return (
    <span className={`text-xs font-extrabold tracking-wide uppercase ${regionColorClass(region.code)}`}>{region.name}</span>
  )
}
