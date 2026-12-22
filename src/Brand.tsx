const atlas = import.meta.glob<string>('./assets/kumpas.png', { eager: true, query: '?inline', import: 'default' })['./assets/kumpas.png']
export const branded = Boolean(atlas)

export function Mascot({ index = 0 }: { index?: number }) {
  if (atlas) return <span className="mascot" role="img" aria-label="KUMPAS" style={{
    backgroundImage: 'url(' + atlas + ')', backgroundPosition: (index % 2 ? '100%' : '0%') + ' ' + (index > 1 ? '100%' : '0%'),
  }} />
  return <svg className="mascot" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M12 88h96M32 110V12M15 100 98 18" stroke="#3aa3cc" strokeWidth="1.4" strokeDasharray="4 4" />
    <path d="M22 16h74l12 12v68l-12 10H22L12 96V26Z" fill="#172e40" stroke="#55748a" strokeWidth="2"/>
    <path d="M25 55h12l13 29 18-48h27m-17 31h17m-8-8v16" stroke="#afff38" strokeWidth="6" fill="none" strokeLinejoin="round"/>
  </svg>
}
export function Logo() {
  return <div className="identity">
    <svg viewBox="0 0 46 44" fill="none" className="mark" aria-hidden="true">
      <path d="M1 21h8L16 37 27 7h17" stroke="currentColor" strokeWidth="5.4" strokeLinejoin="round"/>
      <path d="M26 25h17m-8.5-8.5v17" stroke="currentColor" strokeWidth="4.9" />
    </svg>
    <span className="word">Calc<span>Pass</span></span>
    {branded && <span className="byline">TÜRKİŞİ<br/>ENGINEERING</span>}
  </div>
}
