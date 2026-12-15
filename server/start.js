import express from 'express'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { apiServer } from './api.js'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const app = apiServer()
app.use(express.static(dist))
app.get('/dashboard', (req, res) => {
  if (req.path.endsWith('/')) return res.redirect('/dashboard')
  res.sendFile(join(dist, 'index.html'))
})
const port = Number(process.env.PORT || 3000)
app.listen(port, () => console.log('Portfolio listening on port ' + port))
