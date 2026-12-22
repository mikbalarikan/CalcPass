import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const read = file => readFileSync(file, 'utf8').trim()
const { packages } = JSON.parse(read('package-lock.json'))
const mit = read('LICENSE')
const sections = [mit, read('BRAND.md'), read('src/assets/COPYRIGHTS.txt'), read('src/assets/OFL.txt')]
for (const [folder, pkg] of Object.entries(packages)) {
  if (!folder || pkg.dev) continue
  const files = readdirSync(folder).filter(name => /^(licen[sc]e|notice|copyright)(\..+)?$/i.test(name))
  let license = files.map(name => read(folder + '/' + name)).join('\n\n')
  if (folder === 'node_modules/javascript-natural-sort') {
    license = read(folder + '/naturalSort.js').split('*/')[0] + '*/\n\n' + mit.slice(mit.indexOf('Permission'))
  }
  if (folder === 'node_modules/seedrandom') license = read(folder + '/seedrandom.js').split('*/')[0] + '*/'
  if (!license) throw new Error('Eksik lisans — ' + folder)
  sections.push(folder.replace('node_modules/', '') + ' ' + pkg.version + '\n\n' + license)
}
writeFileSync('src/notices.txt', sections.join('\n\n————————————\n\n'))
