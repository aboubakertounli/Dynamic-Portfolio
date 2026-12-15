import { useRef, useEffect, useState } from 'react'

// A quiet, slowly shifting chord. No audio is initialized until the first press.
export function Sound() {
  const [playing, setPlaying] = useState(false)
  const audio = useRef()
  useEffect(
    () => () => {
      audio.current?.ctx.close()
    },
    [],
  )
  function toggle() {
    if (!audio.current) {
      const ctx = new AudioContext()
      const master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      ;[110, 164.81, 220, 277.18, 329.63, 493.88].forEach((hz, i) => {
        const note = ctx.createOscillator()
        const volume = ctx.createGain()
        const mod = ctx.createOscillator()
        const depth = ctx.createGain()
        note.frequency.value = hz
        mod.frequency.value = 0.04 + i * 0.012
        volume.gain.value = 0.18 / (i + 1)
        depth.gain.value = volume.gain.value * 0.93
        mod.connect(depth).connect(volume.gain)
        note.connect(volume).connect(master)
        note.start()
        mod.start()
      })
      audio.current = { ctx, master }
    }
    const { ctx, master } = audio.current
    ctx.resume()
    master.gain.setTargetAtTime(playing ? 0 : 0.34, ctx.currentTime, playing ? 0.08 : 0.4)
    setPlaying(!playing)
  }
  if (!window.AudioContext) return null
  return (
    <button
      onClick={toggle}
      aria-pressed={playing}
      aria-label="Ambient sound"
      className="sound inline-flex items-center gap-3"
    >
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {[6, 14, 20, 11, 16, 7].map((height, i) => (
          <i key={i} style={{ height, animationDelay: i * -0.31 + 's' }} />
        ))}
      </span>
      Sound {playing ? 'on' : 'off'}
    </button>
  )
}
