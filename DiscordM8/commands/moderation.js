const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const config = require('../config');
const logger = require('../utils/logger');

// Mapa przechowująca informacje o wyciszonych użytkownikach
const mutedUsers = new Map();

async function mute(message, args) {
    // Sprawdź uprawnienia
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return message.reply('❌ Nie masz uprawnień do wyciszania użytkowników!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.mute <@użytkownik> [czas w minutach]`');
    }

    const target = message.mentions.members.first();
    if (!target) {
        return message.reply('❌ Nie znaleziono użytkownika do wyciszenia!');
    }

    if (target.id === message.author.id) {
        return message.reply('❌ Nie możesz wyciszyć samego siebie!');
    }

    if (target.permissions.has(PermissionFlagsBits.Administrator)) {
        return message.reply('❌ Nie można wyciszyć administratora!');
    }

    // Parsuj czas (domyślnie 10 minut)
    let muteTime = config.moderation.defaultMuteTime;
    if (args[1]) {
        const timeInMinutes = parseInt(args[1]);
        if (timeInMinutes > 0 && timeInMinutes <= 1440) { // maksymalnie 24 godziny
            muteTime = timeInMinutes * 60 * 1000;
        }
    }

    try {
        await target.timeout(muteTime, `Wyciszony przez ${message.author.tag}`);

        const embed = new EmbedBuilder()
            .setTitle('🔇 Użytkownik Wyciszony')
            .setColor(config.colors.warning)
            .addFields([
                { name: 'Użytkownik', value: target.user.tag, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Czas', value: `${Math.round(muteTime / 60000)} minut`, inline: true }
            ])
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} wyciszył ${target.user.tag} na ${Math.round(muteTime / 60000)} minut`);

    } catch (error) {
        logger.error('Błąd podczas wyciszania:', error);
        message.reply('❌ Wystąpił błąd podczas wyciszania użytkownika.');
    }
}

async function unmute(message, args) {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return message.reply('❌ Nie masz uprawnień do odciszania użytkowników!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.unmute <@użytkownik>`');
    }

    const target = message.mentions.members.first();
    if (!target) {
        return message.reply('❌ Nie znaleziono użytkownika do odciszenia!');
    }

    try {
        await target.timeout(null, `Odciszony przez ${message.author.tag}`);

        const embed = new EmbedBuilder()
            .setTitle('🔊 Użytkownik Odciszony')
            .setColor(config.colors.success)
            .addFields([
                { name: 'Użytkownik', value: target.user.tag, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true }
            ])
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} odciszył ${target.user.tag}`);

    } catch (error) {
        logger.error('Błąd podczas odciszania:', error);
        message.reply('❌ Wystąpił błąd podczas odciszania użytkownika.');
    }
}

async function kick(message, args) {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
        return message.reply('❌ Nie masz uprawnień do wyrzucania użytkowników!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.kick <@użytkownik> [powód]`');
    }

    const target = message.mentions.members.first();
    if (!target) {
        return message.reply('❌ Nie znaleziono użytkownika do wyrzucenia!');
    }

    if (target.id === message.author.id) {
        return message.reply('❌ Nie możesz wyrzucić samego siebie!');
    }

    if (!target.kickable) {
        return message.reply('❌ Nie mogę wyrzucić tego użytkownika (prawdopodobnie ma wyższe uprawnienia)!');
    }

    const reason = args.slice(1).join(' ') || 'Nie podano powodu';

    try {
        await target.kick(`${reason} - przez ${message.author.tag}`);

        const embed = new EmbedBuilder()
            .setTitle('👢 Użytkownik Wyrzucony')
            .setColor(config.colors.warning)
            .addFields([
                { name: 'Użytkownik', value: target.user.tag, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Powód', value: reason, inline: false }
            ])
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} wyrzucił ${target.user.tag}. Powód: ${reason}`);

    } catch (error) {
        logger.error('Błąd podczas wyrzucania:', error);
        message.reply('❌ Wystąpił błąd podczas wyrzucania użytkownika.');
    }
}

async function ban(message, args) {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
        return message.reply('❌ Nie masz uprawnień do banowania użytkowników!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.ban <@użytkownik> [powód]`');
    }

    const target = message.mentions.members.first();
    if (!target) {
        return message.reply('❌ Nie znaleziono użytkownika do zbanowania!');
    }

    if (target.id === message.author.id) {
        return message.reply('❌ Nie możesz zbanować samego siebie!');
    }

    if (!target.bannable) {
        return message.reply('❌ Nie mogę zbanować tego użytkownika (prawdopodobnie ma wyższe uprawnienia)!');
    }

    const reason = args.slice(1).join(' ') || 'Nie podano powodu';

    try {
        await target.ban({ 
            reason: `${reason} - przez ${message.author.tag}`,
            deleteMessageSeconds: 7 * 24 * 60 * 60 // usuń wiadomości z ostatnich 7 dni
        });

        const embed = new EmbedBuilder()
            .setTitle('🔨 Użytkownik Zbanowany')
            .setColor(config.colors.error)
            .addFields([
                { name: 'Użytkownik', value: target.user.tag, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Powód', value: reason, inline: false }
            ])
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} zbanował ${target.user.tag}. Powód: ${reason}`);

    } catch (error) {
        logger.error('Błąd podczas banowania:', error);
        message.reply('❌ Wystąpił błąd podczas banowania użytkownika.');
    }
}

async function unban(message, args) {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
        return message.reply('❌ Nie masz uprawnień do odbanowywania użytkowników!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.unban <ID użytkownika>`');
    }

    const userId = args[0];
    
    try {
        const bannedUsers = await message.guild.bans.fetch();
        const bannedUser = bannedUsers.get(userId);

        if (!bannedUser) {
            return message.reply('❌ Użytkownik o podanym ID nie jest zbanowany!');
        }

        await message.guild.members.unban(userId, `Odbanowany przez ${message.author.tag}`);

        const embed = new EmbedBuilder()
            .setTitle('✅ Użytkownik Odbanowany')
            .setColor(config.colors.success)
            .addFields([
                { name: 'Użytkownik', value: bannedUser.user.tag, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true }
            ])
            .setTimestamp();

        await message.reply({ embeds: [embed] });
        logger.log(`${message.author.tag} odbanował ${bannedUser.user.tag}`);

    } catch (error) {
        logger.error('Błąd podczas odbanowywania:', error);
        message.reply('❌ Wystąpił błąd podczas odbanowywania użytkownika lub użytkownik nie jest zbanowany.');
    }
}

async function clear(message, args) {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return message.reply('❌ Nie masz uprawnień do usuwania wiadomości!');
    }

    if (args.length < 1) {
        return message.reply('❌ Użycie: `.clear <ilość wiadomości>`');
    }

    const amount = parseInt(args[0]);
    
    if (isNaN(amount) || amount <= 0 || amount > config.moderation.maxClearMessages) {
        return message.reply(`❌ Podaj liczbę między 1 a ${config.moderation.maxClearMessages}!`);
    }

    try {
        const deleted = await message.channel.bulkDelete(amount + 1, true); // +1 bo usuwamy też komendę

        const embed = new EmbedBuilder()
            .setTitle('🧹 Wiadomości Usunięte')
            .setColor(config.colors.info)
            .addFields([
                { name: 'Ilość usuniętych', value: `${deleted.size - 1} wiadomości`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true }
            ])
            .setTimestamp();

        const confirmMessage = await message.channel.send({ embeds: [embed] });
        
        // Usuń wiadomość potwierdzającą po 5 sekundach
        setTimeout(() => {
            confirmMessage.delete().catch(() => {});
        }, 5000);

        logger.log(`${message.author.tag} usunął ${deleted.size - 1} wiadomości`);

    } catch (error) {
        logger.error('Błąd podczas usuwania wiadomości:', error);
        message.reply('❌ Wystąpił błąd podczas usuwania wiadomości (mogą być starsze niż 14 dni).');
    }
}

module.exports = {
    mute,
    unmute,
    kick,
    ban,
    unban,
    clear
};
