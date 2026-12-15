import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { setPassword, directory } from './storage.js'
import { email } from '../src/content.js'

const reader = createInterface({
  input: process.stdin, terminal: true,
  output: new Writable({ write(chunk, encoding, done) { done() } }),
})
try {
  process.stdout.write('Set password for ' + email + ' (hidden input) ')
  const password = await reader.question('')
  if (password.length < 12 || password.length > 256) throw new Error('Use 12 to 256 characters.')
  process.stdout.write('\nConfirm password ')
  if (password !== await reader.question('')) throw new Error('Passwords did not match.')
  await setPassword(password)
  console.log('\nAccount configured in ' + directory)
} finally {
  reader.close()
}
