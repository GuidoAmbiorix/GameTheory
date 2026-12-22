// Crea la huella de tu código de admin. El código no se muestra ni se guarda.
//   node tools/codigo_admin.mjs
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const MIN = 14
if (!process.stdin.isTTY) {
  console.error('Ejecútalo en una terminal normal, para poder escribir el código sin que se vea.')
  process.exit(1)
}

function ask(label) {
  return new Promise((done) => {
    process.stdout.write(label)
    let text = ''
    const onData = (chunk) => {
      for (const c of String(chunk)) {
        if (c === '\u0003') process.exit(1)
        if (c === '\r' || c === '\n') {
          process.stdin.off('data', onData)
          process.stdout.write('\n')
          return done(text)
        }
        if (c === '\u007f' || c === '\b') text = text.slice(0, -1)
        else text += c
      }
    }
    process.stdin.on('data', onData)
  })
}

process.stdin.setRawMode(true)
process.stdin.setEncoding('utf8')
const code = await ask(`Código de admin (mínimo ${MIN} caracteres, no se verá): `)
const again = await ask('Repítelo: ')
process.stdin.setRawMode(false)
process.stdin.pause()

if (code !== again) {
  console.error('No coinciden. No se guardó nada.')
  process.exit(1)
}
if (code.length < MIN) {
  console.error(`Muy corto: usa al menos ${MIN} caracteres. Una frase de cuatro palabras sirve. No se guardó nada.`)
  process.exit(1)
}

const hash = createHash('sha256').update(code).digest('hex')
const old = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : ''
const rest = old.split(/\r?\n/).filter((l) => l && !l.startsWith('ADMIN_CODE_HASH='))
writeFileSync('.env.local', [...rest, `ADMIN_CODE_HASH=${hash}`, ''].join('\n'))
console.log('\nListo. Ya funciona en tu computadora.')
console.log('Para Vercel: Settings > Environment Variables > ADMIN_CODE_HASH, con este valor:\n')
console.log(hash)
