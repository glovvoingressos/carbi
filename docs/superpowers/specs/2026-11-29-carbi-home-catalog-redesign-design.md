# Design: redesign da home e do catálogo Carbi

## Intenção

Refinar a Carbi para que a decisão de compra apareça com clareza e os próprios veículos sejam o foco. As referências enviadas apontam para superfícies claras, módulos compactos, imagens grandes, bastante espaço entre grupos e poucos elementos escuros ou coloridos usados como ênfase.

## Objetivos

- Aplicar a nova direção visual primeiro à home e às áreas públicas de descoberta e inventário: home, busca/listagem de carros e caminhões e páginas públicas de anúncio.
- Dar consistência aos cards, filtros, busca, comparação de preço FIPE, detalhes do veículo e navegação entre essas páginas.
- Usar Anton em títulos, sempre em caixa alta, e TASA no corpo, substituindo Poppins e Barlow.
- Na grade de anúncios da home, mostrar dois cards por linha em celular e quatro em desktop, conforme pedido anterior.
- Preservar conteúdo, rotas, filtros, ordenação, dados de anúncios, schema, indexação e comportamento atual.
- Manter responsividade, foco visível, navegação por teclado e contraste WCAG AA.

## Proposta visual

### Paleta

- Névoa `#F2F3F4`: fundo das páginas e áreas de respiro.
- Branco `#FFFFFF`: cards, filtros e superfícies de leitura.
- Grafite `#151515`: títulos, controles e cards de destaque.
- Lima `#D4F576`: acento para ação primária e estado selecionado.
- Cinza de borda `#E3E5E6`: separadores e limites de controles.

O lima aparece em pontos pequenos e funcionais. Imagens dos veículos, dados de preço e estado de filtros têm prioridade visual. Gradientes e sombras decorativas ficam fora da direção; cartões repousam planos e sobem discretamente em hover/foco.

### Tipografia

- Títulos: Anton, peso 400, caixa alta, entrelinha curta e tamanho responsivo. Anton já tem presença suficiente; evitar peso sintético adicional.
- Texto corrido, controles, filtros e metadados: TASA Orbiter, pesos 400–800.
- A escolha de TASA Orbiter para corpo é uma decisão de implementação porque o pedido especificou TASA sem variante. A outra família TASA disponível, Explorer, fica fora desta fase.
- A troca das variáveis globais de fonte afeta a tipografia de toda a plataforma agora. O redesenho de layout e superfície continua faseado; contas, publicação e administração não entram nesta fase.

### Layout e componentes

Home desktop:

```text
┌────────────── navegação leve e compacta ──────────────┐
│ headline e ações diretas  │ imagem ampla do veículo   │
├──────── cartão em destaque com preço e atributos ─────┤
│ quatro anúncios por linha, imagens e FIPE em primeiro │
└───────────────────────────────────────────────────────┘
```

Home celular:

```text
┌──────── navegação ────────┐
│ imagem do veículo         │
│ título Anton, caixa alta  │
│ ação principal            │
│ ações em blocos           │
│ anúncio em destaque      │
│ dois anúncios por linha   │
└───────────────────────────┘
```

Catálogo desktop mantém filtros numa coluna própria e os anúncios numa grade de duas colunas, como na referência de estoque. No celular, busca e filtros permanecem fáceis de alcançar; cards continuam em duas colunas se legibilidade de preço, versão e FIPE for preservada. Caso o conteúdo não caiba, usar uma coluna no catálogo sem alterar a grade compacta da home.

Cards dão mais área à foto, mostram modelo e preço sem truncamento e deixam ano, km, câmbio e FIPE legíveis. Filtros usam superfícies brancas, rótulos claros e estado ativo escuro. O preto fica concentrado em uma ação principal por grupo e em alguns módulos de destaque; não vira fundo geral.

## Abordagens consideradas

1. **Redesenhar todas as áreas de uma vez.** Entrega uma aparência uniforme mais cedo, mas amplia muito a superfície de regressão porque conta, fluxo de publicação, administração e páginas de inventário usam folhas de estilo diferentes.
2. **Fazer em fases, começando por home e catálogo.** Dá retorno visual rápido na principal jornada de descoberta e permite validar cards e filtros antes de redesenhar conta, publicação e administração. As fontes globais mudam agora; os layouts dessas outras áreas ficam para uma fase posterior.

**Escolha do usuário:** abordagem em fases, começando pela home e pelo catálogo.

## Fora de escopo nesta fase

- Redesenhar páginas autenticadas de conta, chat e notificações.
- Redesenhar fluxos de anunciar carro/caminhão e páginas de administração.
- Alterar autenticação, banco de dados, regras de anúncio, filtros, ordenação, conteúdo SEO ou estratégia de indexação.
- Substituir fotos dos veículos ou adicionar dependências visuais.

## Chamadas deixadas para implementação

- Atualizar os tokens de design e seus arquivos de referência para refletir a nova paleta e tipografia.
- Consolidar busca, filtros, cards, detalhe do anúncio e home sem duplicar regras de estilo.
- Usar imagens existentes, expandindo sua presença nos cards em vez de introduzir elementos decorativos.
- Manter a ordem de trabalho: shell/home, grade e destaque de anúncios, catálogo e filtros, páginas de detalhe, revisão responsiva.
