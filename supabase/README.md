# Migrations

Cada arquivo usa o formato `YYYYMMDDHHMMSS_nome.sql`, com versão de 14 dígitos e
única. O CLI do Supabase usa esse prefixo como chave no histórico
(`supabase_migrations.schema_migrations`); versões repetidas ou com data curta
(8 dígitos) quebram o `db push`.

## Histórico

O banco de produção foi construído em parte pelo dashboard, fora deste
repositório. Em 2026-12-09 o histórico foi reconciliado:

- 20 migrations que existiam apenas no banco foram importadas para cá com o SQL
  original (`20260406…` a `20260725…`), marcadas com um comentário no topo.
- As migrations locais com data curta foram renomeadas para versões completas
  (`20260409` → `20260409000000`, e incrementos de 1s quando havia mais de uma
  no mesmo dia).
- As 28 versões locais foram registradas como aplicadas no banco
  (`supabase migration repair --status applied`), sem reexecutar SQL.

O resultado é `local == remote` para todas as 48 versões e
`db push` sem pendências.

## Aplicando uma migration

```bash
npx supabase db push --remote          # aplica as pendências
npx supabase db push --dry-run --remote  # confere o que seria aplicado
```

Alternativa pontual, sem mexer no histórico:

```bash
npx supabase db query --remote -f supabase/migrations/<arquivo>.sql --yes
```
