

## Problema

O favicon aparece "quebrado" no Lovable porque:
1. **Não há nenhum `<link rel="icon">` no `index.html`** -- foi removido em edições anteriores, então o navegador tenta `/favicon.ico` por padrão
2. O `favicon.ico` é na verdade uma cópia do PNG (não é um ICO real), o que pode causar corrupção dependendo do navegador
3. O `favicon.png` pode estar com dimensões incorretas -- o Google exige **exatamente 48x48px** para o favicon nos resultados de busca

## Tamanhos corretos

| Arquivo | Tamanho | Uso |
|---------|---------|-----|
| `favicon.png` | **48x48 px** | Favicon do navegador + Google Search |
| `pwa-192x192.png` | 192x192 px | PWA / Android |
| `pwa-512x512.png` | 512x512 px | PWA splash / instalação |

## Plano de correção definitiva

### 1. Gerar `favicon.png` correto (48x48)
- Redimensionar `oberon-icon.png` para exatamente **48x48 pixels** e salvar como `public/favicon.png`
- Isso garante que o browser não tente decodificar uma imagem grande como favicon

### 2. Remover `favicon.ico` completamente
- Deletar `public/favicon.ico` (arquivo corrompido/fake)
- Remover a linha de redirect `/favicon.ico → /favicon.png` do `_redirects`

### 3. Adicionar `<link rel="icon">` explícito no `index.html`
- Adicionar dentro do `<head>`:
```html
<link rel="icon" type="image/png" sizes="48x48" href="/favicon.png">
```
- Sem query strings, sem URLs absolutas -- path simples e direto

### 4. Limpar referências desnecessárias
- Manter o manifest sem o ícone 48x48 (manifest é para PWA, não favicon)
- Manter `apple-touch-icon` apontando para `/pwa-192x192.png`

### 5. Incrementar cache reset
- Incrementar versão no `main.tsx` para `v14` para forçar limpeza

