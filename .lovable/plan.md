

## Reativar Auto-Confirm de Email

Como o sistema anti-fraude ja bloqueia cadastros duplicados por IP/fingerprint, a verificacao por email se torna desnecessaria. O controle de acesso fica assim:

1. **Anti-multiconta (IP/fingerprint)** - impede cadastros duplicados
2. **Auto-confirm** - confirma email automaticamente sem enviar email
3. **Aprovacao do admin (is_approved)** - controle final de acesso

### O que sera feito

1. Reativar `auto_confirm_email: true` nas configuracoes de autenticacao
2. Atualizar a mensagem de cadastro em `src/pages/Auth.tsx` para refletir que o usuario so precisa aguardar aprovacao do admin (sem mencionar verificacao de email)

### Detalhes tecnicos

- Configuracao de auth: `auto_confirm_email` sera setado para `true`
- No arquivo `src/pages/Auth.tsx`, a mensagem pos-cadastro sera ajustada para informar apenas sobre a aprovacao do admin
- Nenhuma mudanca no banco de dados necessaria

