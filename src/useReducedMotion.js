import { useSyncExternalStore } from 'react'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(listener) {
  preference.addEventListener('change', listener)
  return () => preference.removeEventListener('change', listener)
}

// Stop pointer effects and animation loops even if the setting changes mid-visit.
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => preference.matches)
}
