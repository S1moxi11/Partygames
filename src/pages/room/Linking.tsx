import { useEffect, useState } from 'react'
import { useOnline } from '@/lib/online'
import { Spinner } from '@/ui/layout'

interface Props {
  label: string
  /** Piste donnée quand l'attente s'éternise alors que le réseau semble là. */
  slow: string
}

/** Attente de la liaison, avec une explication quand elle n'aboutit pas. */
export function Linking({ label, slow }: Props) {
  const online = useOnline()
  const [late, setLate] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setLate(true), 9_000)
    return () => clearTimeout(id)
  }, [])

  const hint = online
    ? late && slow
    : 'Ce téléphone n’a pas Internet, et il en faut pour relier les autres. Le mode « 1 téléphone », lui, marche sans réseau.'
  return (
    <>
      <Spinner label={label} />
      {hint && (
        <p className="mx-auto max-w-[34ch] animate-fade text-center text-balance text-ink-2">{hint}</p>
      )}
    </>
  )
}
