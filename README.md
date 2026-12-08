# Letrinho

Aplicativo literário local em português brasileiro. Crie um perfil, organize a biblioteca, registre sessões de leitura e acompanhe metas e estatísticas. As fases 2 a 8 incluem biblioteca, leitura, registros privados, produtividade, missões e personalização. Ganhe ouro, gemas e XP pela sua atividade local.

## Executar

Use Node.js 22.13 ou superior e npm.

```sh
npm ci
npm run web
```

Abra [localhost:8081](http://localhost:8081). A prévia usa SQLite no navegador e um diretório de arquivos da origem para as fotos. Use um navegador com suporte a SQLite/WASM e ao armazenamento de arquivos da origem. Os horários são configuráveis na web. Os lembretes em segundo plano e de devolução usam as notificações locais do app mobile.

Para execução nativa, use `npm run android` com o Android SDK instalado. No macOS, `npm run ios` usa o Xcode. `npm start` inicia o Metro para um cliente de desenvolvimento. A instalação inicial de dependências requer acesso ao npm. O custo obrigatório de infraestrutura é R$ 0.

## Verificar

```sh
npm run typecheck
npm run lint
npm test
npx expo export --platform android --platform ios
```

Consulte [arquitetura](docs/ARCHITECTURE.md), [dados](docs/DATA_MODEL.md), [escopo das 48 telas](docs/FEATURES.md), [roadmap](docs/ROADMAP.md) e [progresso](docs/PROGRESS.md).
