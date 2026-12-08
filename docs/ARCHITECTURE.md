# Arquitetura

O Letrinho é um aplicativo Expo para Android e iOS. Expo Router organiza a navegação. As telas compõem os componentes de interface e consomem contratos de repositório. A inicialização injeta implementações locais, que acessam o SQLite por consultas parametrizadas. Migrations incrementais mantêm os dados existentes.

O contexto de leitura mantém um snapshot para a interface e atualiza as telas após as operações dos repositórios. SQLite é a fonte persistente dos registros. A escolha de tema passa por um repositório separado. O app web usa a versão WebAssembly do SQLite, com inicialização no navegador.

Os módulos de perfil, biblioteca, sessão, registros privados e produtividade compartilham contratos e funções de domínio. Notificações e arquivos têm implementações específicas por plataforma. As prévias competitivas continuam isoladas do histórico individual.
