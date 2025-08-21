const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus } = require('@discordjs/voice');
const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const logger = require('../utils/logger');

// Mapa przechowująca aktywne połączenia głosowe
const activeConnections = new Map();

async function joinChannel(message, args) {
    try {
        // Sprawdź czy użytkownik jest na kanale głosowym
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) {
            return message.reply('❌ Musisz być na kanale głosowym żeby mnie zaprosić!');
        }

        // Sprawdź uprawnienia bota
        const permissions = voiceChannel.permissionsFor(message.client.user);
        if (!permissions.has(PermissionFlagsBits.Connect) || !permissions.has(PermissionFlagsBits.Speak)) {
            return message.reply('❌ Nie mam uprawnień do dołączenia na ten kanał głosowy!');
        }

        // Sprawdź czy bot już jest połączony na tym serwerze
        if (activeConnections.has(message.guild.id)) {
            const existingConnection = activeConnections.get(message.guild.id);
            existingConnection.destroy();
            activeConnections.delete(message.guild.id);
        }

        // Dołącz na kanał
        const connection = joinVoiceChannel({
            channelId: voiceChannel.id,
            guildId: message.guild.id,
            adapterCreator: message.guild.voiceAdapterCreator,
        });

        // Zapisz połączenie
        activeConnections.set(message.guild.id, connection);

        // Obsługuj zdarzenia połączenia
        connection.on(VoiceConnectionStatus.Ready, () => {
            logger.log(`Bot dołączył na kanał głosowy: ${voiceChannel.name}`);
        });

        connection.on(VoiceConnectionStatus.Disconnected, () => {
            logger.log(`Bot rozłączył się z kanału głosowego`);
            activeConnections.delete(message.guild.id);
        });

        const embed = new EmbedBuilder()
            .setTitle('🔊 Dołączyłem na kanał!')
            .setDescription(`Jestem teraz na kanale **${voiceChannel.name}**`)
            .addFields([
                { name: 'Kanał', value: voiceChannel.name, inline: true },
                { name: 'Użytkowników na kanale', value: voiceChannel.members.size.toString(), inline: true }
            ])
            .setColor(config.colors.success)
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} zaprosił bota na kanał ${voiceChannel.name}`);

    } catch (error) {
        logger.error('Błąd podczas dołączania na kanał głosowy:', error);
        message.reply('❌ Wystąpił błąd podczas dołączania na kanał głosowy.');
    }
}

async function leaveChannel(message) {
    try {
        const connection = activeConnections.get(message.guild.id);
        
        if (!connection) {
            return message.reply('❌ Nie jestem obecnie na żadnym kanale głosowym!');
        }

        connection.destroy();
        activeConnections.delete(message.guild.id);

        const embed = new EmbedBuilder()
            .setTitle('👋 Opuściłem kanał')
            .setDescription('Do zobaczenia!')
            .setColor(config.colors.info)
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} kazał botowi opuścić kanał głosowy`);

    } catch (error) {
        logger.error('Błąd podczas opuszczania kanału głosowego:', error);
        message.reply('❌ Wystąpił błąd podczas opuszczania kanału.');
    }
}

async function voiceStatus(message) {
    const connection = activeConnections.get(message.guild.id);
    
    if (!connection) {
        return message.reply('📢 Nie jestem obecnie na żadnym kanale głosowym. Użyj `.join` żeby mnie zaprosić!');
    }

    const voiceChannel = message.guild.channels.cache.get(connection.joinConfig.channelId);
    
    const embed = new EmbedBuilder()
        .setTitle('🎙️ Status Kanału Głosowego')
        .addFields([
            { name: 'Kanał', value: voiceChannel ? voiceChannel.name : 'Nieznany', inline: true },
            { name: 'Status połączenia', value: connection.state.status, inline: true },
            { name: 'Użytkowników na kanale', value: voiceChannel ? voiceChannel.members.size.toString() : '0', inline: true }
        ])
        .setColor(config.colors.info)
        .setTimestamp();

    await message.reply({ embeds: [embed] });
}

// Funkcja do automatycznego opuszczania pustych kanałów
function setupAutoLeave(client) {
    setInterval(() => {
        activeConnections.forEach((connection, guildId) => {
            try {
                const guild = client.guilds.cache.get(guildId);
                if (!guild) {
                    // Serwer nie istnieje, usuń połączenie
                    connection.destroy();
                    activeConnections.delete(guildId);
                    return;
                }
                
                const voiceChannel = guild.channels.cache.get(connection.joinConfig.channelId);
                if (!voiceChannel) {
                    // Kanał nie istnieje, usuń połączenie
                    connection.destroy();
                    activeConnections.delete(guildId);
                    return;
                }
                
                // Bot opuszcza kanał tylko gdy jest sam (żadnych innych użytkowników)
                const realUsers = voiceChannel.members.filter(member => !member.user.bot);
                if (realUsers.size === 0) {
                    logger.log(`Auto-opuszczanie pustego kanału: ${voiceChannel.name} (żadnych prawdziwych użytkowników)`);
                    connection.destroy();
                    activeConnections.delete(guildId);
                }
            } catch (error) {
                logger.error('Błąd auto-leave:', error);
                // Usuń problematyczne połączenie
                connection.destroy();
                activeConnections.delete(guildId);
            }
        });
    }, 60000); // Sprawdzaj co 60 sekund (mniej agresywnie)
}

module.exports = {
    joinChannel,
    leaveChannel,
    voiceStatus,
    activeConnections,
    setupAutoLeave
};