

## Popup de Recompensa Apenas para Contas Novas

### Problema
Atualmente, o popup aparece para **todos** os usuarios logados que nunca viram o popup (sem entrada no localStorage). Isso faz com que contas antigas tambem vejam o popup ao logar.

### Solucao
Adicionar uma coluna `enabled_at` na tabela `registration_bonus_settings` que registra quando o admin ativou o sistema. No popup, comparar o `created_at` do usuario com esse `enabled_at` -- so mostrar para usuarios criados **apos** a ativacao do sistema.

### O que sera feito

1. **Migracao no banco**: Adicionar coluna `enabled_at` (TIMESTAMPTZ) na tabela `registration_bonus_settings`, com valor inicial = `now()` (data atual)

2. **Admin (`AdminRegistrationBonus.tsx`)**: Ao ativar o sistema (toggle on), salvar o timestamp atual em `enabled_at`

3. **Popup (`RegistrationBonusPopup.tsx`)**: Adicionar verificacao:
   - Buscar `enabled_at` junto com as outras configuracoes
   - Comparar `user.created_at` com `enabled_at`
   - So mostrar o popup se `user.created_at >= enabled_at`
   - Contas criadas antes da ativacao do sistema serao ignoradas automaticamente

### Detalhes tecnicos

**Logica no popup:**
```typescript
// Verificar se a conta foi criada apos a ativacao do sistema
const userCreatedAt = new Date(user.created_at);
const enabledAt = new Date(settings.enabled_at);
if (userCreatedAt < enabledAt) return; // conta antiga, nao mostrar
```

**Migracao SQL:**
```sql
ALTER TABLE public.registration_bonus_settings 
ADD COLUMN enabled_at TIMESTAMPTZ DEFAULT now();
```

**No admin, ao ativar:**
```typescript
// Quando o toggle muda para ativado, salvar enabled_at = now()
if (newValue === true) {
  updates.enabled_at = new Date().toISOString();
}
```

Isso garante que apenas contas criadas **apos** o admin ativar o sistema verao o popup.
