# Área do membro

Scope: `/minha-conta` e suas páginas internas. Visitor mode: Operate.
Audience: compradores e vendedores gerenciando seus anúncios, conversas e dados.
Visual authority: `DESIGN.md` (sistema editorial Carbi, atualizado em 2026-12-09). A área do membro usa a mesma linguagem da home e do catálogo; não é um produto visual separado.

## Direction contract

THESIS: uma área de trabalho editorial para acompanhar veículos e negociações, com navegação e carteira à esquerda, perfil e atividade no centro e próximas ações à direita.

OWN-WORLD: canvas branco, tinta `#111110`, painéis `#F9F9F9`, fios de 1px e tipografia TASA. Rótulos em monoespaçada minúscula, cantos 0, sem sombras de card. Nada de lima, lilás ou Poppins. O único acento cromático é o verde/vermelho semântico da FIPE.

STORY: reconhecer sua conta, selecionar uma tarefa ou veículo, consultar a atividade e agir. Perfil e segurança ficam em abas e configurações, sem alongar o dashboard com formulários.

FIRST VIEWPORT: trilho compacto de ícones e carteira com indicadores e lista de veículos; cabeçalho com avatar, nome e contatos; abas, atividade e conversas no centro; ações laterais em painel `#F9F9F9`, separadas por fios. No mobile, navegação inferior, conteúdo em uma coluna e detalhes progressivos.

FORM: direção fixada pelo `DESIGN.md`; a interação assinatura continua sendo selecionar um veículo na carteira e atualizar o resumo contextual. Transições de estado de 160–180ms; movimento reduzido desativa animações. A prévia/atividade deve parecer uma extensão da home, não um dashboard de cards arredondados.

FINISH: revisão final contra `DESIGN.md`, contraste WCAG AA, foco visível, estados vazios/carregando/erro e responsividade. Nada é considerado pronto sem essa checagem.

Constraints: autenticação real, edição, upload e gerenciamento existentes; sem dados inventados. Empty/loading/error states acessíveis. Layout próprio sem navbar/footer públicos duplicados. Usar as primitivas instaladas quando os estilos globais do registry conflitam com a identidade editorial.
