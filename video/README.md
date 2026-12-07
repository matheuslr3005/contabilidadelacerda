# Vídeo Reels do site (1080×1920)

`compose.html` monta o palco (logo + desktop + celular rodando o site ao vivo) com uma única linha do tempo,
então tudo fica sincronizado. `record.js` grava a composição.

```bash
python3 -m http.server 8765        # na raiz do repositório
node video/record.js ./out         # gera o .webm
ffmpeg -ss 0.75 -i out/*.webm -t 42.9 -vf fps=30 -c:v libx264 -crf 17 -pix_fmt yuv420p video/lacerda-reels-site.mp4
```
Para mudar tempos e ações, edite a seção "linha do tempo" em `compose.html`.
