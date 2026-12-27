import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, MessageCircle, Search, TrendingUp, Truck } from 'lucide-react'
import { antonFont, heroFont } from './home-font'
import HeroHeadline from './HeroHeadline'
import '../../app/home-hero.css'

export default function HomeHero() {
  return (
    <section className={`hh ${heroFont.variable} ${antonFont.variable}`} aria-labelledby="home-hero-title">
      <div className="hero-editorial">
        <div className="hero-editorial-heading">
          <HeroHeadline />
        </div>
        <div className="hero-editorial-image">
          <Image src="/images/home-hero-desktop.webp" alt="SUV preto em uma estrada no deserto, imagem ilustrativa" fill priority unoptimized sizes="(max-width: 1280px) 100vw, 1240px" />
        </div>
        <div className="hero-editorial-intro">
          <p>Um lugar para encontrar, comparar e negociar seu próximo veículo.</p>
          <Link href="/anunciar-carro">Anuncie grátis <ArrowUpRight size={17} /></Link>
        </div>
        <div className="hero-editorial-actions">
          <Link href="/qual-carro"><TrendingUp size={20} /><span><strong>Compare com a FIPE</strong><small>Saiba se o preço está justo</small></span><ArrowUpRight size={18} /></Link>
          <div><MessageCircle size={20} /><span><strong>Chat interno</strong><small>Negocie sem expor seu telefone</small></span></div>
          <Link href="/caminhoes"><Truck size={20} /><span><strong>Caminhões à venda</strong><small>Encontre o caminhão certo</small></span><ArrowUpRight size={18} /></Link>
          <a href="#pesquise-placa"><Search size={20} /><span><strong>Pesquise pela placa</strong><small>Consulte os dados do veículo</small></span><ArrowUpRight size={18} /></a>
        </div>
      </div>
    </section>
  )
}
