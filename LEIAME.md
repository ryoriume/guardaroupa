# Guarda-roupa

Seu guarda-roupa pessoal: fotografe cada peça (o fundo sai sozinho), monte looks no quadro e guarde fotos suas vestindo.

- **Site:** arquivos estáticos na pasta `public/`, publicados na Cloudflare (Workers)
- **Dados:** por enquanto ficam guardados só no celular (no próprio navegador/app instalado)
- **Recorte do fundo:** roda no próprio celular, sem mandar fotos para ninguém. Na primeira vez baixa uns 55 MB (use Wi-Fi), depois fica guardado.
- **Celular:** instala como app (PWA)

```
guarda-roupa/
├── public/                 ← é ESTA pasta que vai para a Cloudflare
│   ├── index.html          o app inteiro
│   ├── recorte.js          o recortador de fundo
│   ├── ort/                motor do recortador (onnxruntime-web, licença MIT)
│   ├── modelo/             modelo de recorte IS-Net (licença Apache 2.0), em 2 partes
│   ├── sw.js               deixa o app abrir rápido e avisa quando tem novidade
│   ├── manifest.webmanifest, icon.svg, icon-192.png, icon-512.png
│   └── _headers            regras de cache
├── wrangler.jsonc          diz para a Cloudflare publicar a pasta public
└── LEIAME.md               este passo a passo
```

## Pôr no ar (uma vez só)

1. Entre em [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Import a repository**.
2. Escolha o repositório **ryoriume/guardaroupa** (se ele não aparecer, autorize a Cloudflare a ver esse repositório no GitHub).
3. Nome do projeto: `guardaroupa` (o nome `guarda-roupa` já existe na sua conta, provavelmente o app antigo). Deixe o comando de build vazio. Comando de deploy: `npx wrangler deploy`.
4. Clique em **Deploy**. O endereço vai ser algo como `https://guardaroupa.<seu-nome>.workers.dev`.

A partir daí, cada mudança enviada para o `main` publica sozinha.

## Instalar no celular

- **Android (Chrome):** abra o endereço, menu ⋮ → **Instalar app**.
- **iPhone (Safari):** abra o endereço, **Compartilhar** → **Adicionar à Tela de Início**.

## Atualizar depois

Em `public/sw.js`, aumente a versão (`guarda-roupa-v3` → `guarda-roupa-v4`). É isso que faz aparecer o aviso **"Tem novidade no Guarda-roupa"**.

## Testar no computador

```bash
python -m http.server 8765 --directory public
```

Depois abra `http://localhost:8765`.

## Bom saber

- Como os dados ficam só no aparelho, apagar os dados do navegador ou desinstalar o app apaga as peças. Guardar na nuvem (Supabase, como no Florescer) é um próximo passo.
- O recortador usa só peças com licença livre para uso comercial, então dá para levar o app para a Play Store no futuro.

## Se a Cloudflare parar de publicar sozinha

No GitHub, vá em Settings → Applications → Cloudflare Workers and Pages → Configure e confira se o repositório `guardaroupa` está na lista de acesso. Depois, na Cloudflare, em guardaroupa → Settings → Builds, o repositório precisa aparecer conectado.
