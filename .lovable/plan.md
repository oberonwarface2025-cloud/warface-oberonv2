

## Enviar comando ao bot como usuário do Telegram

### Problema atual
O sistema usa a Bot API para enviar `/activatepin nick pin` - mas como bots nao leem mensagens de outros bots no Telegram, o comando nunca e executado.

### Solucao
Usar a **Telegram Client API (MTProto)** para enviar a mensagem como um usuario real do Telegram diretamente ao bot de ativacao. Assim o bot recebe a mensagem como se um usuario estivesse digitando o comando.

### Pre-requisitos (voce precisara fornecer)
1. **API ID e API Hash** - obtidos em https://my.telegram.org (secao "API development tools")
2. **Session String** - gerada uma unica vez fazendo login com seu numero de telefone. Vou criar uma edge function auxiliar para gerar essa string.
3. **Username ou ID do bot de ativacao** - para quem o comando sera enviado

### Etapas de implementacao

**1. Criar edge function `generate-telegram-session`**
- Funcao auxiliar para gerar a session string uma unica vez
- O usuario informa API ID, API Hash e numero de telefone
- Recebe codigo de verificacao do Telegram e gera a session string
- Essa string sera salva como secret para uso futuro

**2. Atualizar edge function `activate-pin`**
- Substituir o envio via Bot API pelo envio via Client API (MTProto)
- Usar a biblioteca GramJS (compativel com Deno) para conectar como usuario
- Enviar `/activatepin nick pin` diretamente na conversa privada com o bot de ativacao
- O bot recebera a mensagem como se fosse de um usuario real

**3. Atualizar `mercadopago-webhook`**
- Mesma alteracao: usar Client API ao inves de Bot API para auto-ativacao apos compra

**4. Atualizar Admin Panel**
- Adicionar campos para configurar: API ID, API Hash, Session String e Username/ID do bot de ativacao
- Remover campos de Token/Chat ID do bot antigo (ou manter como fallback)

### Fluxo apos implementacao

```text
Compra aprovada
    |
    v
Site conecta ao Telegram como usuario (MTProto)
    |
    v
Envia "/activatepin nick pin" na DM do bot
    |
    v
Bot recebe como mensagem de usuario real
    |
    v
Bot executa o comando e ativa o PIN
```

### Secrets necessarios
- `TELEGRAM_API_ID` - ID da API do Telegram
- `TELEGRAM_API_HASH` - Hash da API do Telegram  
- `TELEGRAM_SESSION_STRING` - String de sessao (gerada uma vez)
- Username ou ID do bot de ativacao (salvo no banco site_settings)

### Detalhes tecnicos
- Biblioteca: GramJS via esm.sh para compatibilidade com Deno edge functions
- A session string mantem a autenticacao sem precisar re-logar
- O envio sera feito via `client.sendMessage(botUsername, { message: "/activatepin nick pin" })`

