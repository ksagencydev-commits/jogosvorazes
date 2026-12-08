# Operação offline

As funcionalidades pessoais usam SQLite e arquivos privados. Biblioteca, sessões, marcações, diário, avaliações, metas, calendário e estatísticas funcionam localmente. As fotos ficam no diretório persistente do app ou na origem do navegador, e o SQLite armazena suas referências. As notificações de leitura e de empréstimos são agendadas pelo sistema operacional no app nativo.

Os timestamps persistentes permitem retomar uma sessão ao reiniciar o app. Períodos em pausa ficam fora do tempo de leitura. Os indicadores agregam as sessões pelo dia local de encerramento. A instalação não usa serviços de rede para biblioteca, imagens ou dados pessoais.

Backup e restauração ficam para a fase de validação local. Sem backup, a desinstalação ou a limpeza dos dados do navegador pode eliminar seus registros.
