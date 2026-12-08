import { Fragment, type CSSProperties } from 'react'

const words = [
  { text: 'O', marked: false },
  { text: 'carro', marked: false },
  { text: 'certo,', marked: false },
  { text: 'sem', marked: true },
  { text: 'a', marked: true },
  { text: 'complicação', marked: true },
  { text: 'do', marked: false },
  { text: 'mercado.', marked: false },
]

export default function HeroTitle() {
  return (
    <h1 id="e-title" className="e-hero-title">
      {words.map((word, index) => (
        <Fragment key={`${word.text}-${index}`}>
          <span
            className="e-word"
            style={{ '--i': index } as CSSProperties}
          >
            <span className={word.marked ? 'e-lime' : undefined}>{word.text}</span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </h1>
  )
}
