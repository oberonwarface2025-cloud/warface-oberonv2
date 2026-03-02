

## Plano: Separar notificações de armas do grupo de vendas

### Problema
Atualmente, as funções `mercadopago-webhook` e `gm-test-purchase` enviam detalhes das armas E o botão de confirmação no grupo de vendas (`TELEGRAM_CHAT_ID`). O correto é:

- **Grupo de vendas** (`-1003593022396`): Apenas dados da venda (produto, valor, nick, PINs) — sem lista de armas, sem botão de confirmação
- **Grupo de armas** (`-1003753863920`): Lista de armas com botão "Confirmar Entrega"

### Alterações

#### 1. `supabase/functions/mercadopago-webhook/index.ts`
- Remover a seção de armas (`weaponsSection`) da mensagem enviada ao grupo de vendas
- Remover o `reply_markup` (botão de confirmação) da mensagem de vendas
- Quando houver armas, incluir apenas uma nota simples como "🔫 Armas: aguardando seleção" sem listar detalhes
- Após enviar a notificação de venda, se houver armas selecionadas e `weaponRequestId`, enviar uma segunda mensagem para `TELEGRAM_WEAPONS_CHAT_ID` com os detalhes das armas e o botão de confirmação

#### 2. `supabase/functions/gm-test-purchase/index.ts`
- Mesma lógica: remover detalhes de armas e botão da mensagem de vendas
- Adicionar envio separado para o grupo de armas (`TELEGRAM_WEAPONS_CHAT_ID`) com detalhes e botão

#### 3. Enviar teste com botão
- Após implementação, enviar mensagem de teste para o grupo de armas com `weaponRequestId` para validar o botão "Confirmar Entrega"

### Resumo do fluxo final

```text
Compra aprovada
  ├─► Grupo de Vendas: "NOVA VENDA! Pacote X, R$Y, Nick Z" (sem armas)
  └─► Grupo de Armas: "PEDIDO DE ARMAS: AK-47, M4..." + botão ✅ Confirmar Entrega
```

