// Semgrep's TypeScript rules skip .vue files, so this copies each component's
// <script> into a .ts file it can read. Everything else becomes blank lines, so
// a finding's line number is the same in the .vue file.
//
//   node .github/scripts/extract-vue-scripts.mjs app vue-scripts
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parse } from 'vue/compiler-sfc'

const [from, to] = process.argv.slice(2)
const files = globSync(`${from}/**/*.vue`)
if (files.length === 0) throw new Error(`No .vue files in ${from}`)

for (const file of files) {
  const { descriptor } = parse(readFileSync(file, 'utf8'))
  const blocks = [descriptor.script, descriptor.scriptSetup]
    .filter((block) => block !== null)
    .sort((a, b) => a.loc.start.offset - b.loc.start.offset)
  let code = ''
  for (const { content, loc } of blocks) {
    code += '\n'.repeat(loc.start.line - 1 - (code.split('\n').length - 1)) + content
  }
  const copy = join(to, `${file}.ts`)
  mkdirSync(dirname(copy), { recursive: true })
  writeFileSync(copy, code)
}
console.log(`Copied the scripts of ${files.length} components to ${to}`)
