# Vídeo Reels do site (1080×1920, com áudio)

`compose.html` monta o palco (logo + desktop + celular rodando o site ao vivo) com **uma única linha do tempo**,
então tudo fica sincronizado: o que anda/abre num, anda/abre no outro.

O render é **determinístico** (quadro a quadro, sem depender de tempo real), por isso a qualidade é alta:
captura em 2160×3840 (DSF 2), reduz com lanczos para 1080×1920, H.264 CRF 14 + AAC 192 kbps.

```bash
python3 -m http.server 8765                      # na raiz do repositório (outro terminal)
python3 video/trilha.py trilha.wav 42.9          # trilha original sintetizada (piano elétrico + pad, 84 bpm)
ffmpeg -i trilha.wav -af loudnorm=I=-18:TP=-2 -ar 48000 trilha_n.wav
node video/render.js trilha_n.wav video/lacerda-reels-site.mp4 30 2
```

`render.js <audio.wav> <saida.mp4> [fps=30] [dsf=2] [limite_de_quadros]` — leva ~2 min para os 42,9 s.
Para mudar tempos e ações, edite a seção "linha do tempo" em `compose.html`.
Para trocar a música, passe outro `.wav`/`.mp3` no lugar de `trilha_n.wav`.

`record.js` é o gravador antigo em tempo real (gera .webm de baixa qualidade); mantido só como referência.

## Reels de Natal (`natal.html`)

Papai Noel passa voando no trenó com as renas (fundo preto, uma única vez) e, depois, aparece a árvore de números dourada com a mensagem de boas festas.
Mesma técnica: tudo é função do tempo (`window.__render(t)`), renderizado quadro a quadro.

```bash
python3 -m http.server 8765                           # na raiz do repositório
python3 video/natal_trilha.py natal.wav 16.4          # trilha original ("We Wish You a Merry Christmas", domínio público)
ffmpeg -i natal.wav -af "loudnorm=I=-14.5:TP=-1.5:LRA=9:linear=true,volume=0.25" -ar 48000 natal_n.wav   # volume=0.25 -> música bem baixinha de fundo
PAGE=natal.html node video/render.js natal_n.wav video/natal-lacerda-reels.mp4 30 2
```
Post estático do feed (4:5): `video/natal-post.html` → `node postshot` (ver abaixo) gera `natal-post-feed.png`.

Para pré-visualizar um instante: abra `natal.html` e rode `__seek(4.5)` no console.
