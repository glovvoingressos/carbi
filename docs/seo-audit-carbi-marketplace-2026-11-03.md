# Auditoria SEO da Carbi — marketplace de carros e caminhões

**Data:** 3 de novembro de 2026  
**Escopo:** revisão do código Next.js com foco em páginas de estoque, anúncios individuais de carros e caminhões, indexação, metadados, dados estruturados, `robots.txt` e sitemaps.

## Como a auditoria foi feita

Apliquei os critérios de auditoria técnica, e-commerce e marketplace do [claude-seo](https://github.com/AgriciDaniel/claude-seo), adaptados a um marketplace de veículos usados anunciado por terceiros. O runner oficial do repositório é integrado ao Claude Code e não está instalado neste ambiente Codex; por isso, a auditoria foi feita sobre o código local, sem executar scripts baixados do repositório.

O acesso automatizado ao site publicado expirou durante a tentativa de abertura. Não consegui confirmar respostas HTTP de produção, rastrear as páginas públicas, validar os dados no Rich Results Test nem consultar Search Console, CrUX ou PageSpeed. Por esse motivo, não atribuí uma pontuação geral nem tratei comportamento local como medição de produção.

## Resumo

A arquitetura já separa a intenção de compra de carros e caminhões, cria páginas para anúncios individuais e controla a indexação de filtros e páginas geradas por estoque. Encontrei dois ajustes localizados e corrigi ambos: o limite de estoque para indexar páginas de categoria e a estrutura da oferta nos dados JSON-LD dos anúncios.

Não identifiquei, nesta revisão do código, um bloqueio geral de rastreamento. O estado real de produção continua pendente de uma checagem online após a publicação.

## Ajustes feitos

### 1. Páginas de categoria só ficam indexáveis com estoque suficiente

Antes, uma categoria com apenas um anúncio podia receber `index,follow`, embora o sitemap já exigisse pelo menos três resultados úteis. Agora a regra usa o mesmo mínimo do marketplace e também respeita categorias explicitamente marcadas como não indexáveis por falta de atributos confirmados.

Isso evita que segmentos como “econômicos” ou “7 lugares” sejam tratados como páginas de busca válidas sem dados confiáveis para sustentar a classificação. Arquivos: `src/app/categorias/[intent]/page.tsx` e `src/lib/category-intents.ts`.

### 2. Oferta dos anúncios usa preço válido e condição no objeto `Offer`

O JSON-LD agora cria uma oferta apenas quando o preço é numérico, finito e maior que zero. A condição “usado” fica dentro do `Offer`, junto do preço, moeda, disponibilidade e URL. Anúncios com oferta continuam identificados como `Product` e `Car` ou `Vehicle`; páginas de catálogo sem oferta não recebem marcação de produto comercial.

O Google documenta que resultados avançados de produto são voltados a páginas sobre um único produto e recomenda marcar páginas de produto, não páginas de categoria. A presença do schema não garante exibição de resultado avançado. Fontes: [diretrizes de Product snippets](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) e [tipo Offer no Schema.org](https://schema.org/Offer). Arquivo: `src/components/seo/JSONLD.tsx`.

## Pontos fortes encontrados no código

- A página inicial, a busca de carros, a área de caminhões e os anúncios individuais têm títulos, descrições e canonicals próprios.
- Busca com filtros e parâmetros é marcada para não competir com páginas canônicas de categoria.
- A Carbi mantém URLs distintas para anúncios de caminhões; o caminho genérico do anúncio redireciona caminhões para sua página própria.
- Os sitemaps usam anúncios públicos ativos, excluem páginas geradas sem estoque suficiente e declaram o sitemap de imagens em `robots.ts`.
- Metadados dos anúncios descrevem o preço pedido e a comparação FIPE como disponível somente quando há referência.
- O JSON-LD é serializado com escape de caracteres de script, e as imagens de veículo são convertidas para URLs HTTP(S) absolutas.

## Ações pendentes para produção

1. **Após publicar:** confirmar status HTTP, host canônico, redirecionamentos, `robots.txt`, `/sitemap.xml` e `/sitemap-images`.
2. **Validar os templates reais:** usar um anúncio de carro, um de caminhão, uma categoria com estoque e outra sem estoque no Rich Results Test e na inspeção de URL do Search Console. Confirmar que o HTML inicial contém canonical, `noindex` quando aplicável e JSON-LD.
3. **Medir desempenho:** rodar PageSpeed Insights para celular e desktop nas páginas inicial, busca e anúncio; consultar CrUX/Search Console para dados de campo, se houver amostra suficiente. Nenhuma métrica de CWV foi medida nesta auditoria.
4. **Acompanhar o limite do sitemap:** o código protege o sitemap principal antes de 50 mil URLs. Se o inventário se aproximar do limite configurado, dividir anúncios, páginas de catálogo e páginas editoriais em sitemaps menores e usar um índice.
5. **Consultar Search Console:** verificar cobertura e desempenho por grupo de páginas, especialmente anúncios individuais, páginas de categoria e rotas de caminhões. Não foi possível confirmar indexação, impressões ou cliques nesta revisão.

## Pontuação

**Pontuação geral: não atribuída.** Uma pontuação seria especulativa sem rastreamento da versão publicada, medição de desempenho e dados de Search Console. A análise acima descreve apenas evidências verificadas no código local.
