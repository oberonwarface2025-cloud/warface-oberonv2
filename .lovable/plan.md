
# Plano: Validar Nick no Servidor do Jogo Antes de Permitir a Compra

## Objetivo
Quando o jogador digitar o nick no modal de confirmacao, o site vai consultar o servidor do jogo (mesmo endpoint que ja temos acesso) para verificar se o nick existe. Se o servidor retornar erro (jogador nao encontrado), a compra sera bloqueada ate o usuario digitar um nick valido.

## Como vai funcionar

1. O usuario clica em "Comprar"
2. O modal de confirmacao de nick aparece
3. Ao clicar em "Confirmar Nick e Comprar", o sistema envia o nick para uma edge function que consulta o servidor do jogo
4. Se o servidor confirmar que o jogador existe -> compra liberada
5. Se o servidor retornar erro (nick nao encontrado) -> mensagem de erro aparece no modal e a compra fica bloqueada ate corrigir o nick

## Detalhes Tecnicos

### 1. Criar Edge Function `validate-player-nick`
- Vai buscar as configuracoes do servidor (`game_server_url`, `game_server_token`) da tabela `site_settings`
- Faz uma requisicao POST ao servidor do jogo com o nick informado (endpoint `/validateplayer` ou similar derivado da URL base)
- Retorna `{ valid: true }` se o jogador for encontrado, ou `{ valid: false, message: "Nick nao encontrado" }` se nao existir
- Se o servidor estiver offline, permite a compra como fallback para nao bloquear vendas

### 2. Atualizar `NickVerificationModal.tsx`
- Ao clicar em "Confirmar Nick e Comprar", chamar a edge function `validate-player-nick`
- Se o nick for invalido, exibir mensagem de erro em vermelho dentro do modal (ex: "Jogador nao encontrado no servidor! Verifique o nick e tente novamente")
- O botao so libera a compra quando o nick for validado com sucesso
- Estado de loading enquanto valida

### 3. Registrar a nova edge function no `supabase/config.toml`
- Adicionar `[functions.validate-player-nick]` com `verify_jwt = false`

## Fluxo Visual

```text
[Usuario clica Comprar]
        |
        v
[Modal de Nick aparece]
        |
        v
[Digita o nick e clica Confirmar]
        |
        v
[Edge Function consulta servidor do jogo]
        |
   +---------+---------+
   |                   |
   v                   v
[Nick existe]     [Nick NAO existe]
   |                   |
   v                   v
[Libera compra]   [Erro: "Jogador nao 
                   encontrado! Corrija
                   o nick"]
```
