# O nginx da VPS

Cópias **exactas** da configuração que corre na VPS, para que não viva só lá.
Copiadas a 30/11/2026.

| Aqui | Na VPS |
|---|---|
| `anossacasa.conf` | `/etc/nginx/sites-enabled/anossacasa` (ficheiro, não ligação) |
| `seguranca.conf` | `/etc/nginx/snippets/seguranca.conf` |

O nginx serve **só a app web** (`anossacasa.app`), a partir de
`/var/www/anossacasa`. O servidor da casa (`casa.anossacasa.app`) não passa
por aqui: chega pelo túnel da Cloudflare ao PocketBase em `127.0.0.1:8095`.

## O que cada regra faz

- `location /` — tudo o que não é ficheiro cai no `index.html`: é a app.
- `location ~ ^/(privacidade|termos)/?$` — as duas páginas legais, com ou sem
  barra no fim, a partir de `public/privacidade.html` e `public/termos.html`.
  São os endereços dados à Google no ecrã de consentimento.
- `rewrite ^/nossa-casa/(.*)$` — o `app.json` tem `baseUrl: "/nossa-casa"`
  para a página do GitHub; isto apanha endereços antigos com esse prefixo.
  ⚠ A construção para a VPS faz-se com `baseUrl: ""`.
- As linhas `# managed by Certbot` são do Certbot (Let's Encrypt): renovam-se
  sozinhas e não se editam à mão.

## ⚠ Mudar a configuração

Mude **na VPS e aqui**, as duas — senão a cópia mente. Na VPS, antes de
recarregar, guarde a anterior e teste:

```sh
cp -a /etc/nginx/sites-enabled/anossacasa /root/anossacasa.nginx.antes-<motivo>
nginx -t && systemctl reload nginx
```
