# Gamificação

Valores de produto planejados. A demonstração da Fase 1 exibe exemplos de interface. O resgate local será transacional e idempotente. Recompensas por resenhas públicas e batalhas são futuras.

## Economia virtual

O aplicativo terá quatro recursos.

### Ouro

Moeda comum adquirida por atividades literárias.

Utilizada para comprar:

- Avatares.
- Molduras.
- Temas comuns.
- Decorações.
- Sons.
- Marca-páginas.
- Capas especiais.
- Acessórios.

### Gemas

Moeda rara adquirida por conquistas, sequências e desafios.

Utilizada para:

- Cosméticos raros.
- Animações especiais.
- Proteção de sequência.
- Temas exclusivos.
- Acessórios especiais.
- Efeitos de vitória.
- Decorações raras.

### XP

Experiência permanente utilizada para subir de nível.

Não poderá ser gasto.

### Troféus

Pontuação competitiva utilizada para definir a patente da Arena.

Não poderá ser utilizada como moeda de compra.

## Recompensas

Valores iniciais planejados

| Atividade | Ouro | Gemas | XP |
|---|---:|---:|---:|
| Ler por 15 minutos | 15 | 0 | 20 |
| Ler por 30 minutos | 30 | 0 | 40 |
| Cumprir meta diária | 50 | 0 | 60 |
| Criar marcação válida | 5 | 0 | 5 |
| Publicar resenha válida | 25 | 0 | 30 |
| Finalizar livro | 150 | 5 | 200 |
| Vencer batalha | 300 | 15 | 250 |
| Empatar batalha | 150 | 5 | 125 |
| Perder batalha válida | 75 | 0 | 75 |
| Sequência de 7 dias | 200 | 10 | 150 |
| Sequência de 30 dias | 500 | 30 | 500 |
| Desafio mensal | 750 | 50 | 800 |
| Meta anual | 3000 | 150 | 5000 |

Centralize os valores em configurações.

Evite valores hardcoded espalhados pelas telas.

As recompensas por duração de uma mesma sessão não devem ser acumuladas indevidamente.

Implemente limites diários e identificadores únicos de resgate.

## Sistema de sequência

O usuário deverá cumprir sua meta diária elegível para manter a sequência.

Marcos:

- 3 dias: 50 ouros.
- 7 dias: 200 ouros e 10 gemas.
- 14 dias: avatar exclusivo e 15 gemas.
- 30 dias: 500 ouros e 30 gemas.
- 60 dias: tema exclusivo e 50 gemas.
- 100 dias: estante lendária e 100 gemas.
- 180 dias: roupa exclusiva do Letrinho.
- 365 dias: título lendário e 500 gemas.

Considere o fuso horário do usuário.

Evite recompensas duplicadas.

Permita proteção de sequência.

Não utilize mensagens manipulativas, ameaçadoras ou que culpabilizem o usuário por não ler.

## Sistema competitivo

### Patentes

- Bronze: 0–299 troféus.
- Prata: 300–699.
- Ouro: 700–1199.
- Platina: 1200–1999.
- Esmeralda: 2000–2999.
- Diamante: 3000–4499.
- Mestre: 4500–5999.
- Lenda Literária: 6000 ou mais.

### Resultados

- Vitória: +25 troféus.
- Empate: +5 troféus.
- Derrota: -10 troféus.
- Abandono: -15 troféus.

O saldo de troféus não poderá ficar negativo.

Modos casuais não deverão alterar troféus.

### Segurança competitiva

Prepare suporte para:

- Validação de sessões.
- Cronômetro controlado pelo servidor.
- Limites plausíveis.
- Detecção de registros duplicados.
- Prevenção de manipulação de pontuação.
- Detecção de partidas combinadas.
- Limites de recompensas.
- Histórico de partidas.
- Auditoria.
- Denúncia de jogadores.

Não afirme que o sistema consegue comprovar a leitura física do usuário.

Não utilize recompensas financeiras vinculadas a páginas autodeclaradas.

## Implementação das fases 7 e 8

- Carteira começa em zero. A maior faixa atingida de duração paga uma vez por sessão, até três sessões remuneradas por dia. Marcações válidas pagam até cinco vezes ao dia. Resenhas com pelo menos 30 caracteres rendem uma recompensa por livro.
- Conclusões remuneradas acontecem no salvamento de uma sessão com avanço até a última página. Edições manuais de páginas preservam o histórico e não emitem esses créditos.
- Níveis usam o limiar `100 × nível × (nível − 1)`. O saldo e XP são atualizados junto com o lançamento.
- Missões são calculadas por dia, semana ou mês local, com resgate manual. O catálogo fixa critérios, preços e recompensas e o SQLite registra a elegibilidade consumida.
- Marcos de sequência são resgatados uma vez por instalação e registram suas recompensas antes de exibir a celebração. Um consumível pode proteger apenas o dia anterior quando existem dias consecutivos elegíveis antes da falha.
- Compras de itens permanentes são únicas. A proteção pode ser adquirida mais de uma vez por meio de transações distintas. O quiz aceita uma tentativa por pergunta por dia e remunera até três acertos.
- Cosméticos são aplicados por espaço de equipamento ou por livro. Itens de quarto permanecem no inventário ao serem movidos ou retirados.
