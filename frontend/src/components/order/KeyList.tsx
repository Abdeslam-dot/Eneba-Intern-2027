import { useState } from 'react'
import type { DeliveredKey } from '../../types/api'
import { maskKey } from '../../utils/format'

/** Delivered activation keys: hidden until revealed (people share screens), with a copy button. */
export function KeyList({ keys, platform }: { keys: DeliveredKey[]; platform: string }) {
  return (
    <ul className="space-y-2" aria-label="Activation keys">
      {keys.map((key) => (
        <KeyRow key={key.id} code={key.code} />
      ))}
      <li className="text-xs text-faint">Redeem on {platform}. Demo keys are fictional and will not activate anything.</li>
    </ul>
  )
}

function KeyRow({ code }: { code: string }) {
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setRevealed(true) // clipboard blocked: at least show it so it can be copied by hand
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-2 border border-line bg-page-deep px-3 py-2">
      <code className="flex-1 font-mono text-sm tracking-wider break-all" aria-label={revealed ? 'Activation key' : 'Hidden activation key'}>
        {revealed ? code : maskKey(code)}
      </code>
      <button type="button" onClick={() => setRevealed((r) => !r)} className="text-xs font-bold text-muted hover:text-white">
        {revealed ? 'Hide' : 'Reveal'}
      </button>
      <button type="button" onClick={copy} className="text-xs font-bold text-cta hover:underline" aria-live="polite">
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </li>
  )
}
