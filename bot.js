const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', (qr) => {
    console.log('📱 Escaneia este QR Code com o teu WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ Bot conectado e pronto!');
});

client.on('message', async (msg) => {
    const body = msg.body.trim();
    const chat = await msg.getChat();

    // Só responde em grupos ou mensagens diretas
    const isGroup = chat.isGroup;

    // Detectar links suportados
    const youtubeRegex = /https?:\/\/(www\.)?(youtube\.com|youtu\.be)\S+/i;
    const tiktokRegex = /https?:\/\/(www\.)?tiktok\.com\S+/i;
    const twitterRegex = /https?:\/\/(www\.)?(twitter\.com|x\.com)\S+/i;
    const facebookRegex = /https?:\/\/(www\.)?facebook\.com\S+/i;

    const isSupported =
        youtubeRegex.test(body) ||
        tiktokRegex.test(body) ||
        twitterRegex.test(body) ||
        facebookRegex.test(body);

    if (!isSupported) {
        // Comando de ajuda
        if (body === '!ajuda' || body === '!help') {
            await msg.reply(
                `🤖 *Bot Downloader*\n\n` +
                `Envia um link e eu descarrego para ti!\n\n` +
                `✅ *Suportado:*\n` +
                `🎬 YouTube\n` +
                `🎵 TikTok\n` +
                `🐦 Twitter/X\n` +
                `📘 Facebook\n\n` +
                `Basta colar o link aqui! 👇`
            );
        }
        return;
    }

    // Extrair URL do texto
    const urlMatch = body.match(/https?:\/\/\S+/);
    if (!urlMatch) return;
    const url = urlMatch[0];

    await msg.reply('⏳ A descarregar... aguarda um momento!');

    const outputPath = path.join('/tmp', `download_${Date.now()}`);
    const command = `yt-dlp -o "${outputPath}.%(ext)s" --max-filesize 15m --no-playlist "${url}"`;

    exec(command, async (error, stdout, stderr) => {
        if (error) {
            console.error('Erro:', error);
            await msg.reply('❌ Não consegui descarregar este link. Tenta outro!');
            return;
        }

        // Encontrar ficheiro descarregado
        const files = fs.readdirSync('/tmp').filter(f => f.startsWith(`download_`) && f.includes(outputPath.split('/tmp/')[1]));

        if (files.length === 0) {
            await msg.reply('❌ Ficheiro não encontrado após download.');
            return;
        }

        const filePath = path.join('/tmp', files[0]);
        const ext = path.extname(files[0]).toLowerCase();

        try {
            const media = MessageMedia.fromFilePath(filePath);

            if (['.mp4', '.webm', '.mov'].includes(ext)) {
                await client.sendMessage(msg.from, media, {
                    caption: '🎬 Aqui está o teu vídeo!',
                    sendMediaAsDocument: false
                });
            } else if (['.mp3', '.m4a', '.ogg', '.wav'].includes(ext)) {
                await client.sendMessage(msg.from, media, {
                    caption: '🎵 Aqui está o teu áudio!'
                });
            } else {
                await client.sendMessage(msg.from, media, {
                    caption: '📁 Aqui está o teu ficheiro!'
                });
            }

            // Apagar ficheiro após enviar
            fs.unlinkSync(filePath);

        } catch (sendError) {
            console.error('Erro ao enviar:', sendError);
            await msg.reply('❌ Erro ao enviar o ficheiro. O ficheiro pode ser demasiado grande (limite: 15MB).');
        }
    });
});

client.initialize();
