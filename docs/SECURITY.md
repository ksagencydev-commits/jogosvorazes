# Segurança e privacidade

A Fase 1 usa SQL parametrizado para entrada de dados e mantém as preferências no sandbox nativo. O backup automático Android fica desabilitado. O aplicativo não armazena credenciais nem contém código de autenticação. SQLite usa a proteção de arquivos do dispositivo.

Nas próximas fases, validar formulários e backups, solicitar permissões apenas no fluxo de uso e evitar dados pessoais em logs. Versionar backups e validar caminhos e arquivos de mídia antes de restaurar. Recursos sociais exigem controles de privacidade, moderação, bloqueio e denúncia. No Supabase futuro, aplicar RLS por proprietário, validar economia no servidor e manter chaves privilegiadas fora do app.

A auditoria npm da fundação registrou um aviso moderado em minimatch, propagado para @expo/fingerprint e Expo. A correção automática sugerida retrocede para o SDK 52. A fundação mantém a linha estável 58 e registra a pendência de atualização upstream. Referência: https://github.com/advisories/GHSA-g3hv-75wg-m249.
