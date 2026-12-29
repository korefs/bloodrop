<h1 align="center">Bloodrop</h1>

<p align="center">
  <strong>Envie um arquivo direto do seu computador. A outra pessoa só precisa de um navegador.</strong><br>
  Sem conta e sem deixar uma cópia na nuvem. Escrito em <a href="https://github.com/anomalyco/blood">Blood</a>.
</p>

<p align="center">
  <a href="#como-compartilhar">Como compartilhar</a> ·
  <a href="#quando-usar-a-nuvem">Quando usar a nuvem</a> ·
  <a href="#privacidade">Privacidade</a> ·
  <a href="#desenvolvimento">Desenvolvimento</a>
</p>

![O painel do Bloodrop compartilhando Fotos de férias.zip, ao lado do navegador do destinatário com o botão Receber via P2P](docs/bloodrop.png)

O Bloodrop é o novo nome do FastDrop, reescrito do zero. O app funciona no **Windows 10 e 11 (64 bits)**. Quem recebe pode usar qualquer sistema com um navegador atual. Os testes foram feitos no Windows 11 e no Chrome.

## Como compartilhar

1. **Escolha o arquivo.** Abra o Bloodrop pelo ícone ao lado do relógio e arraste o arquivo para o painel, ou clique em **Selecionar arquivos**.
2. **Envie o link.** Clique em **Compartilhar** e depois em **Copiar link**. Cada envio tem um link próprio.
3. **Receba no navegador.** Quem abre o link clica em **Receber via P2P** e, no fim, em **Salvar arquivo**.

> [!IMPORTANT]
> **Mantenha o Bloodrop aberto até a outra pessoa terminar.** Você pode fechar o painel, porque o envio continua pelo ícone da bandeja. Não mova nem edite o arquivo durante o envio.

### Se a transferência não começar

| O que aparece | O que fazer |
| --- | --- |
| **Você precisa de um link** | O endereço chegou incompleto. Copie o link de novo e envie tudo, incluindo `#magnet=…`. |
| **Sem pares** | Ninguém se conectou ainda. Confirme que a outra pessoa clicou em **Receber via P2P**. |
| **Conexão interrompida** | Confira se o Bloodrop continua aberto e clique em **Tentar novamente**. Algumas redes bloqueiam conexões diretas. Nesse caso, use a nuvem. |

Pastas e arquivos vazios não podem ser enviados. Para mandar uma pasta, compacte-a antes.

## Quando usar a nuvem

Use a nuvem se você precisa desligar o computador antes do download ou se a rede impede a conexão direta. Clique em **Nuvem** no arquivo, escolha o provedor e confirme em **Enviar cópia**. O Bloodrop nunca envia uma cópia sem essa confirmação.

- **Se der certo**, o envio direto para, e você precisa mandar o **novo link**. O anterior deixa de funcionar.
- **Se falhar**, o envio direto continua como estava.

Os provedores ficam em **Configurações → Conexões**:

<details>
<summary><strong>Google Drive</strong> · conectar uma conta</summary>

1. No Google Cloud, ative a API do Google Drive, configure a tela de consentimento e crie um cliente OAuth do tipo **Aplicativo para computador**.
2. No Bloodrop, abra **Google Drive** e informe o **Client ID** e o **Client secret**. Eles também podem vir das variáveis `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.
3. Clique em **Conectar Google Drive** e autorize no navegador.

O app só acessa os arquivos que ele mesmo envia (escopo `drive.file`) e libera a leitura para quem tiver o link. Sua organização pode bloquear essa liberação.

</details>

<details>
<summary><strong>S3 compatível e Supabase</strong> · configurar um bucket</summary>

Use um bucket só para isso, com leitura pública, e chaves que só acessem esse bucket. No S3 compatível, informe o endpoint HTTPS. No Supabase, informe o identificador do projeto. Se os arquivos forem servidos por outro domínio, preencha a **URL pública base**.

**Testar conexão** grava e apaga um arquivo pequeno quando o serviço não permite uma simples consulta.

</details>

<details>
<summary><strong>0x0.st</strong> · hospedagem pública, sem conta</summary>

Não envie nada privado por aqui. Consulte antes os [limites e o prazo de retenção do serviço](https://0x0.st/).

</details>

## Privacidade

**Qualquer pessoa com o link pode baixar o arquivo.** Para conteúdo sensível, proteja o arquivo com senha e envie a senha por outro canal.

- **Caminho do arquivo:** no envio direto, os dados vão do seu computador para o navegador por WebRTC, com criptografia no transporte. Rastreadores públicos só apresentam os dois lados.
- **Endereço IP:** os participantes, os rastreadores e o servidor STUN usado na conexão podem ver o seu IP.
- **Link:** o nome e o identificador do arquivo ficam depois do `#`, parte que o navegador não envia ao servidor.
- **Fim do envio:** **Parar**, remover o arquivo da lista ou sair do app encerra o envio e invalida o link. Cópias já enviadas à nuvem continuam lá.
- **Suas configurações:** ficam em `%USERPROFILE%\.bloodrop\config.json`. A autorização do Google é criptografada pelo Windows. **As chaves S3 e o Client secret não são**, então não compartilhe esse arquivo.

## Vindo do FastDrop

Na primeira abertura, o Bloodrop importa o histórico, as conexões S3 e as preferências de `~/.fastdrop/config.json`, sem alterar o arquivo original. Você só precisa conectar o Google Drive outra vez e religar **Iniciar com o Windows**, se usava. Não há versão para macOS.

## Limitações

- **O executável não é assinado.** O Windows pode exibir um alerta na primeira abertura. Durante o desenvolvimento, o Microsoft Defender também bloqueou uma compilação de teste depois que a opção **Iniciar com o Windows** foi ligada (`Behavior:Win32/Persistence.A!ml`). Assinar o executável é o caminho recomendado antes de distribuí-lo.
- **As atualizações são manuais.** O app avisa quando há versão nova e abre a página de download.
- **O Blood ainda é experimental**, principalmente no Windows. Por isso, as versões das ferramentas são fixas.

## Desenvolvimento

Você precisa de Windows, Git, CMake, Visual Studio 2022 com as ferramentas de C++, [Blood 0.0.26](https://github.com/anomalyco/blood) e LLVM (testado com a versão 23.1.7).

```powershell
.\tools\setup.ps1    # uma vez: compila a biblioteca WebRTC em app\vendor
.\tools\build.ps1    # gera build\bloodrop e build\receiver
.\build\bloodrop\Bloodrop.exe
```

Para distribuir o app, envie a pasta `build\bloodrop` inteira. O `datachannel.dll` precisa ficar ao lado do executável.

| Comando | Resultado |
| --- | --- |
| `blood check` | Verifica os tipos de todo o projeto. |
| `blood test core --engine native` | Testa links, protocolo BitTorrent, assinaturas S3 e login do Google. |
| `blood test app --engine native` | Testa as regras do painel, o histórico e a importação do FastDrop. |
| `.\tools\build.ps1 app` | Compila só o app. |
| `.\tools\build.ps1 receiver` | Compila só o receptor. |

### Como o projeto se divide

| Pasta | O que contém |
| --- | --- |
| [`core`](core) | Links, protocolo e assinaturas. É código puro, usado pelo app e pelo receptor. |
| [`app`](app) | O app de Windows: painel, bandeja, envio P2P e provedores de nuvem. |
| [`receiver`](receiver) | A página que recebe os arquivos, compilada para WebAssembly. O navegador só expõe WebRTC e armazenamento a JavaScript, então [`host.js`](receiver/web/host.js) faz essa ponte. |
| [`tools`](tools) | Preparação e compilação. |

O app usa [libdatachannel](https://github.com/paullouisageneau/libdatachannel) para o WebRTC. As licenças das bibliotecas vão junto com o app, em `licenses`.

### Testar os dois lados no mesmo computador

```powershell
python -m http.server 5174 --directory build\receiver
```

Compartilhe um arquivo e, no link copiado, troque `https://fdrop.kore.rest/receiver` por `http://localhost:5174/`, mantendo o `#magnet=…`. O teste ainda usa os rastreadores públicos.

<details>
<summary><strong>Publicar o receptor no Cloudflare Pages</strong></summary>

O receptor agora é compilado no Windows, então publique a pasta pronta no projeto `fastdrop`:

```powershell
npx wrangler pages deploy build\receiver --project-name fastdrop
```

O comando de build antigo do projeto (`npm run build:receiver`) não existe mais. Desative a publicação automática para que um push não tente usá-lo.

Para usar outro domínio, associe-o em **Custom domains**, altere `RECEIVER_URL` em [`core/share.blood`](core/share.blood) e compile o app de novo. Se trocar os rastreadores, atualize também a política de segurança em [`receiver/web/_headers`](receiver/web/_headers).

</details>

---

[Repositório](https://github.com/korefs/fastdrop) · Licença MIT
