'use client'

import { useState } from 'react'

const choices = [
  { values: ['carro certo', 'seminovo'] },
  { values: ['preços', 'FIPE'] },
  { values: ['clareza', 'confiança'] },
]

export default function HeroHeadline() {
  const [selected, setSelected] = useState([0, 0, 0])
  function next(index: number) {
    setSelected(current => current.map((value, i) => i === index ? (value + 1) % choices[i].values.length : value))
  }
  function word(index: number) {
    const { values } = choices[index]
    return <button type="button" className="hero-word" onClick={() => next(index)} aria-label={`${values[selected[index]]}. Mostrar outra opção`}><span key={selected[index]} className="hero-word-text">{values[selected[index]]}</span></button>
  }
  return <h1 id="home-hero-title">Encontre o <span className="hero-word-group">{word(0)},</span> compare {word(1)} e negocie com <span className="hero-word-group">{word(2)}.</span></h1>
}
