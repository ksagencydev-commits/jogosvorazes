# Modelo de dados

A migration 1 cria `local_profile` e `user_preferences`. A migration 2 acrescenta avatar, foto e gêneros ao perfil e cria a biblioteca, sessões, conclusões, coleções, marcações, diário, resenhas, metas, lembretes, desejos e empréstimos. O inicializador usa `PRAGMA user_version`, habilita chaves estrangeiras e preserva os perfis e preferências existentes.

| Tabelas | Dados e regras |
| --- | --- |
| local_profile, user_preferences | Perfil local com UUID e preferência de aparência da instalação |
| books, collections, collection_books | Livros com progresso e ciclo, favoritos e associações muitos-para-muitos |
| sessions, completions | Estados de sessão, timestamps e conclusão única por UUID de livro e ciclo |
| bookmarks, journal, reviews | Registros privados; uma avaliação por livro, marcações múltiplas e vínculo opcional do diário |
| goals | Período, unidade, datas e vigência; uma meta diária de minutos e uma anual de livros ativas |
| reminders, loans | Preferências de lembretes e identificadores do agendamento nativo; histórico de devoluções |
| wishes | Prioridade, categoria e aquisição; conversão transacional para a biblioteca |

Um índice único parcial limita a sessão ativa a uma por instalação. Salvar a sessão, gravar páginas, atualizar o livro e registrar a conclusão é uma operação transacional. O tempo deriva dos timestamps e do acumulado em pausa. Uma sessão finalizada compõe o dia local do encerramento, sem rateio entre dias. Releituras começam um novo ciclo e mantêm o histórico anterior.

Fotografias são armazenadas no diretório persistente do aplicativo ou no armazenamento de arquivos do navegador. SQLite registra referências, e os indicadores são derivados das sessões, conclusões e metas versionadas.

## Evolução planejada

Missões, conquistas, sequência protegida, economia, inventário, itens equipados, personalização e quiz usarão novas migrations. O livro e ciclo identificam a conclusão disponível para futuras recompensas idempotentes.

## Migration 3 — Economia e personalização

A terceira migration adiciona `wallet`, `wallet_transactions`, `achievements`, `reward_chests`, `inventory`, `equipped_items`, `cover_styles`, `streak_celebrations`, `streak_protections`, `room_style` e `quiz_attempts`. As tabelas existentes e os seus registros são preservados.

Os catálogos e regras ficam em TypeScript. As aquisições, desbloqueios, tentativas e resgates são registros persistidos. A carteira, o lançamento e a operação que o originou são gravados na mesma transação. Chaves estáveis identificam sessão, dia, ciclo de leitura, missão/período, conquista, marco, abertura de baú e resposta do quiz. O banco impede saldo negativo, e o resgate é revalidado pelo repositório.
