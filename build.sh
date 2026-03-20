#!/bin/bash
# Instalar yt-dlp
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
chmod a+rx /usr/local/bin/yt-dlp

# Instalar ffmpeg
apt-get install -y ffmpeg

# Instalar dependências Node
npm install
