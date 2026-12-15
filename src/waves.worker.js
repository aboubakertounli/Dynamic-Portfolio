import { createWaveField } from './waveField'

let update
self.onmessage = ({ data }) => {
  if (data.type === 'init') update = createWaveField(data.canvas)
  else update(data)
}
