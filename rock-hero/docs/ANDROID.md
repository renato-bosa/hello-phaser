# The Lost Band — Android

O projeto usa Capacitor 8 para executar o mesmo jogo Phaser dentro do aplicativo.
A pasta `android/` é o projeto nativo e deve ser versionada. `dist/` e os arquivos
copiados por `cap sync` são gerados e ficam fora do Git.

## Configuração inicial

- Nome no aparelho: **The Lost Band**.
- Identificador inicial: **br.com.fungames.thelostband**, baseado em `fungames.com.br`.
- Android mínimo: **7.0 / API 24**; compile/target SDK: **36**.
- Orientação: horizontal nos dois sentidos (`sensorLandscape`).
- `versionCode`: **1** em `android/app/build.gradle`. Aumentar a cada envio à Play.
- `versionName`: lido de `window.GAME_VERSION` em `index.html` durante a compilação.
- Ícone e splash: **provisórios, do template Capacitor**. Substituir antes da publicação.

Confirme o identificador antes do primeiro envio ao Google Play: ele identifica o
aplicativo permanentemente na loja. Se mudar agora, atualize `capacitor.config.json`,
`applicationId`/`namespace` no Gradle, `strings.xml` e o pacote/caminho de `MainActivity.java`.

## Preparar o computador

1. Instale [Node.js LTS](https://nodejs.org/) **22 ou superior**, incluindo npm.
2. Instale [Android Studio](https://developer.android.com/studio), Otter 2025.2.1 ou superior.
3. No SDK Manager, instale **Android SDK Platform 36**, **Android SDK Build-Tools** e
   **Android SDK Platform-Tools**. O projeto usa **JDK 21**; selecione um JDK 21 nas
   configurações do Gradle se a versão incluída no Studio for diferente.
4. Abra um novo PowerShell e execute:

```powershell
cd C:\Github\hello-phaser\rock-hero
npm ci
npm run android:sync
npm run android:open
```

O Android Studio deve abrir `rock-hero/android/`. Aguarde o Gradle Sync terminar.
O primeiro sync/compilação baixa as ferramentas e dependências e precisa de internet;
o jogo empacotado carrega o conteúdo localmente.

Não é necessário concluir a validação da conta Play para compilar e testar localmente.

## Primeiro APK de teste

Com o projeto sincronizado no Android Studio, use a ação de gerar APK no menu Build
(o nome varia entre versões: Generate/Build APKs). Também é possível usar:

```powershell
npm run android:apk
```

O resultado fica em:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

O comando detecta o Java do Android Studio na instalação padrão do Windows. Para
outras instalações, defina `JAVA_HOME` apontando para JDK 21 e `ANDROID_HOME` para
o SDK, ou deixe o Studio criar `android/local.properties`. Não versione esses caminhos.

Para instalar pelo Android Studio, conecte um aparelho com depuração USB habilitada,
aceite a autorização no próprio aparelho, selecione-o e clique em Run. Com `adb`
disponível no PATH, a alternativa é:

```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

O APK de debug é assinado automaticamente com uma chave de desenvolvimento e serve
para testes locais. Ele não é o pacote final de publicação.

## Teclado no emulador Windows

No Android Emulator **37.3.10**, com o AVD Android 16 deste projeto, a opção
**Enforce keycode forwarding** impediu que as setas físicas chegassem ao jogo.
Para testar com o teclado, abra **… → Settings → General** e use:

- **Send keyboard shortcuts to:** `Emulator controls (default)`.
- **Enforce keycode forwarding:** desativado.

Feche as configurações e clique dentro da tela do jogo para dar foco ao Android.
A barra lateral do emulador também recebe foco e pode consumir as teclas.

| Ação | Tecla no emulador |
| --- | --- |
| Andar / navegar | Setas |
| Pular | Espaço |
| Confirmar menus | Enter |
| Voltar / pausar | Ctrl + Backspace, botão Voltar do emulador ou X virtual |

**Esc não é encaminhado corretamente nessa configuração.** Ctrl + Backspace
aciona o Voltar nativo do Android, que o aplicativo já integra à navegação do jogo.
Enter não está associado ao pulo durante a fase. Essas opções são do emulador;
não alteram os controles virtuais do aplicativo nem o teclado da versão web.

O jogo ainda não tem integração dedicada com gamepads. Validar teclado não valida
joystick: suporte a botões, D-pad e eixos analógicos requer implementação e teste
com controle físico, inclusive conexão/desconexão durante o jogo.

## Atualizar o jogo

Depois de mudar código, mapas, músicas ou sprites, rode `npm run android:sync`
antes de compilar novamente no Studio. `npm run android:apk` já faz essa sincronização.

O build copia o código e os assets de execução para `dist/`, substitui o Phaser CDN
pelo **mesmo Phaser 3.80.1** e inclui a fonte Rock Salt e as licenças das duas dependências.
Não inclui instaladores, projetos Piskel, mapas arquivados, previews, MIDI ou o WAV
de edição; o jogo usa as músicas em MP3. Se adicionar um novo formato de recurso,
atualize a lista de extensões em `scripts/build-android-web.cjs`.

A versão web continua usando seu `index.html` original. O pacote Android acrescenta
áreas seguras para recortes de tela, barras do sistema ocultas, botão Voltar integrado
ao botão X e pausa da fase ao sair do aplicativo. Os controles são liberados ao perder
o foco, evitando movimento preso. O progresso continua em localStorage, separado do
site e sem migração automática. Desinstalar ou limpar os dados apaga esse progresso;
o backup Android está desativado nesta configuração inicial.

## Verificação no aparelho

- Primeiro início em modo avião: menu, fonte, música, fases e cutscenes.
- Dois toques simultâneos: andar e pular; deslizar entre os direcionais.
- Botão Voltar: pausa durante a fase e navegação dos menus.
- Sair durante uma fase e retornar: áudio interrompido em segundo plano, fase pausada
  e controles liberados; continuar deve retomar o jogo.
- Fechar/reabrir: slots e progresso preservados.
- Rotação, notch, teclado de nome do jogador, telas pequenas e desempenho.
- Fases dos cinco mundos, chefes, resgates e conclusão.

A verificação no navegador não substitui esses testes no WebView Android.

## Depois dos testes: AAB para Google Play

No Android Studio, use **Build → Generate Signed App Bundle / APK → Android App Bundle**.
Crie/selecione uma **chave de upload**, guarde o arquivo e as senhas em local seguro fora
do repositório e mantenha um backup. Selecione `release` e gere o AAB assinado.
Depois siga o fluxo do Play App Signing no Play Console.

`npm run android:bundle` gera um **AAB release sem assinatura** na configuração atual,
útil para conferir a compilação. Ele **não está pronto para upload**; use o assistente
de assinatura acima para gerar o pacote de publicação.

Antes da loja, ainda faltam ícone/splash definitivos, testes físicos, revisão das
licenças dos assets do jogo e materiais/declarações da ficha do Google Play. A validação
da conta e as etapas de testes exigidas pelo Play Console são separadas do empacotamento.

## Referências oficiais

- [Ambiente do Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup)
- [Fluxo de desenvolvimento](https://capacitorjs.com/docs/basics/workflow)
- [API de destino exigida pelo Google Play](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Assinatura de aplicativos Android](https://developer.android.com/studio/publish/app-signing)
