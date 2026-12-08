# Supabase futuro

Após autorização, usar Auth para vincular a instalação a uma conta, PostgreSQL com RLS para dados do proprietário e Storage privado para mídias. Realtime ficará restrito a eventos que precisam de baixa latência. Classificações, economia oficial, partidas e recompensas oficiais dependem de RPCs transacionais e validação no servidor. Edge Functions podem complementar as RPCs quando necessário.

A sincronização deverá reutilizar UUIDs e enviar mutações idempotentes com versão e identificador de operação. Preservar exclusões com registros de remoção, aplicar atualizações condicionais à versão e apresentar conflitos em edições que não podem ser mescladas sem perder informação. Sessões e transações serão deduplicadas pela chave da operação. Validar o vínculo e o escopo de propriedade antes da primeira importação. Separar a economia local da competitiva oficial.

Catálogo externo, recursos sociais, notificações remotas, moderação e painel administrativo continuam planejados. O painel futuro inclui usuários, catálogo, missões, desafios, economia, loja, conquistas, Arena, temporadas, torneios, moderação, anti-cheat, notificações, assinaturas, suporte, configurações e auditoria. O dashboard do Supabase é a opção inicial para administração técnica.
