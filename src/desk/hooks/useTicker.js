import { useEffect, useState } from 'react'

// Один таймер на весь экран: и часы, и все запасы.
export function useTicker(intervalMs = 15000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
