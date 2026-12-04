# Lacerda Contabilidade — site

Site institucional estático (HTML + CSS + JS puro, sem build) para **contabilidadelacerda.com.br**.

## Rodar localmente
```bash
python3 -m http.server 8000   # ou: npx serve .
```
Abra http://localhost:8000

## Publicar
Qualquer hospedagem estática serve (Vercel, Netlify, Cloudflare Pages, GitHub Pages).
Na Vercel: importe o repositório — não precisa de configuração (`vercel.json` já define cache e headers).

## Onde editar
- **Textos/serviços:** `index.html` (cada serviço fica em `.svc__item`).
- **WhatsApp:** constante `WA_NUMBER` em `assets/js/main.js`.
- **Cores/fontes:** variáveis `:root` em `assets/css/styles.css`.
- **Diagnóstico (quiz):** objeto `QUESTIONS` em `assets/js/main.js`.
- **Logos de clientes:** `assets/img/cliente-*.webp` + lista em `#clientes`.

## Destaques
Hero interativo (canvas + medalhão 3D), explorador de serviços, diagnóstico em 3 perguntas que monta a mensagem de WhatsApp, formulário → WhatsApp, contadores animados, SEO local (JSON-LD `AccountingService`), acessível (teclado, `prefers-reduced-motion`) e mobile-first.

Tags do Google Analytics (`G-DP8W1QVGCZ`) e Google Ads (`AW-17505413583`) do site anterior foram mantidas.
