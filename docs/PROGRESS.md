# Progresso

| Fase | Entrega |
| --- | --- |
| 1 — Fundação | Expo, sistema visual, SQLite e navegação |
| 2 — Experiência inicial | Onboarding, perfil local, avatar, foto, preferências e painel com dados reais |
| 3 — Biblioteca | Cadastro, edição, exclusão, detalhes, favoritos, filtros, grade/lista, coleções e capas locais |
| 4 — Leitura | Temporizador, cronômetro, Pomodoro, pausa, recuperação, resumo, progresso e releituras |
| 5 — Registros | Marcações pesquisáveis, diário e resenhas privadas com estrelas |
| 6 — Produtividade | Metas, lembretes locais, calendário, estatísticas, sequência, desejos, empréstimos e retrospectiva |

As operações de sessão e conclusão são transacionais. O painel mostra os registros gravados, e as telas competitivas apresentam prévias identificadas. Recompensas, moedas, loja e inventário seguem no roadmap.

## Verificação

Os testes do repositório usam SQLite e cobrem perfil, preferências, livros, coleções, validação, reabertura do banco, pausa e retomada, proteção contra sessões simultâneas ou duplicadas, conclusão, metas, sequência, totais, marcações, diário, avaliação, desejos e empréstimos. A câmera e o agendamento de notificações nativas precisam de validação em aparelho. Na web, os horários são persistidos e o envio recorrente em segundo plano fica disponível no app nativo.

TypeScript, ESLint, dez testes e a exportação dos bundles Android e iOS passaram. Exportação de bundle verifica o empacotamento; instalação e execução em aparelho seguem pendentes.

No Chrome em localhost, foram verificados o perfil inicial, a escolha de capa pela galeria, o cadastro e os detalhes do livro, a sessão com pausa e retomada, o salvamento do progresso, marcação, diário e a recuperação dos dados ao reabrir a página.
A verificação no navegador também confirmou avaliação por estrelas, meta diária de páginas, calendário, estatísticas com os dados da sessão e salvamento de um horário de lembrete.

## Fases 7 e 8 — Auditoria e gamificação local

- Cabeçalho interno com retorno explícito e rota alternativa. Cadastro, edição, lembretes e registros privados retornam ao contexto anterior com feedback de salvamento.
- Layouts responsivos, ilustrações locais, barra de recursos, biblioteca com filtros por formato, cartões de registros e progresso circular.
- Lembretes com formulário próprio, controles de horário, dias em pt-BR, chaves de ativação e teste separado.
- Economia transacional, níveis, missões diárias/semanais/mensais, conquistas, desafio mensal, sequência e proteção, baús, carteira, loja, inventário, personalização e quiz.
- Arena e Ranking mantêm as prévias competitivas. Custo obrigatório de infraestrutura de R$ 0.
