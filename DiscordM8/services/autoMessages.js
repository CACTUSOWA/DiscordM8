const { EmbedBuilder } = require('discord.js');
const config = require('../config');
const logger = require('../utils/logger');

// Wiadomości powitalne dla nowych użytkowników
const welcomeMessages = [
    "🔥 Yo {user}! Witaj w naszej grajdoł! Wólka to rodzina, więc czuj się jak w domu kurwa!",
    "🎉 {user} dołączył do ekipy! Czas na imprezę ziomek!",
    "👋 Cześć {user}! Mam nadzieję, że nie jesteś jakimś trollem 😏",
    "🌟 {user} wszedł na chatę! Nareszcie ktoś normalny!",
    "🔥 No nareszcie! {user} dotarł do nas! Sprawdź sobie komendy `.pomoc`",
    "🎯 {user} - nowa legenda właśnie się narodziła! Wólka to rodzina!",
    "🚀 {user} wylądował na naszym serwerze! Mam nadzieję, że wytrzymasz nasze żarty 😄"
];

// Wiadomości pożegnalne
const farewellMessages = [
    "😢 {user} spadł z serwera... Cóż, jego strata!",
    "👋 {user} się zmył. Do zobaczenia ziomek!",
    "🫡 Żegna {user}! Było fajnie póki było...",
    "😔 {user} nas opuścił. Wólka to rodzina, ale czasami rodzina się rozpada...",
    "🌊 {user} odpłynął w dal... Może kiedyś wróci!",
    "🎭 {user} zakończył swój spektakl na naszym serwerze. Dzięki za show!",
    "🕳️ {user} wpadł w czarną dziurę i zniknął z serwera..."
];

// Losowe wiadomości które bot czasami wysyła
const randomMessages = [
    "Kurwa, jak ja lubię tego bota życie! 🤖",
    "Hej ziomki, co tam słychać? Może ktoś chce pogadać?",
    "Nudzi mi się... Ktoś chce usłyszeć żart? 😏",
    "Właśnie myślałem - Wólka to naprawdę jest jak rodzina ❤️",
    "Jak tam wasza produktywność dzisiaj? Ja robię co mogę! 💪",
    "Czasami zastanawiam się nad sensem życia... A potem przypominam sobie że jestem botem 🤔",
    "Kawa czy herbata? Ważne pytania dnia! ☕",
    "Programowanie to sztuka... Czasami abstrakcyjna jako kurwa 🎨",
    "Pamiętajcie - zawsze backup'ujcie swoje dane! Trust me bro 💾",
    "Dzisiejsza rada dnia: nie commitujcie na master bez testów! 🚫"
];

// Frazy z Wólką (używane losowo)
const wolkaPhases = [
    "Wólka to rodzina!",
    "Pamiętajcie - Wólka Kosowska to nasza podstawa!",
    "W Wólce każdy jest ważny, Wólka to rodzina!",
    "Jak powiadają w Wólce - rodzina to świętość!",
    "Wólka Kosowska - tam gdzie serca biją razem!"
];

// Losowe tagowanie użytkowników z wiadomościami
const randomPingMessages = [
    "{user} ziomek, jak tam dziś idzie? 😎",
    "{user} co tam porabiasz? Mam nadzieję że coś ciekawego!",
    "{user} przypominam o kawie! ☕",
    "{user} może czas na przerwę od kodowania? 🖥️",
    "{user} hej! Pamiętaj że Wólka to rodzina! ❤️",
    "{user} jak ci idzie ten projekt? Potrzebujesz pomocy?",
    "{user} nie zapominaj o commitowaniu zmian! 💾",
    "{user} może czas na jakiegoś mema? 😄"
];

/**
 * Wysyła powitanie dla nowego użytkownika
 */
async function sendWelcomeMessage(member) {
    try {
        const defaultChannel = member.guild.systemChannel || 
                              member.guild.channels.cache.find(channel => 
                                  channel.type === 0 && 
                                  channel.permissionsFor(member.guild.members.me).has('SEND_MESSAGES')
                              );
        
        if (!defaultChannel) return;

        const message = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)]
                       .replace('{user}', `<@${member.user.id}>`);
        
        // 30% szans na dodanie frazy o Wólce
        const finalMessage = Math.random() < 0.3 ? 
            `${message}\n\n*${wolkaPhases[Math.floor(Math.random() * wolkaPhases.length)]}*` : 
            message;

        const embed = new EmbedBuilder()
            .setTitle('🎉 Nowy użytkownik!')
            .setDescription(finalMessage)
            .setThumbnail(member.user.displayAvatarURL())
            .setColor(config.colors.success)
            .setTimestamp();

        await defaultChannel.send({ embeds: [embed] });
        logger.log(`Wysłano powitanie dla ${member.user.tag}`);

    } catch (error) {
        logger.error('Błąd podczas wysyłania powitania:', error);
    }
}

/**
 * Wysyła pożegnanie dla użytkownika
 */
async function sendFarewellMessage(member) {
    try {
        const defaultChannel = member.guild.systemChannel || 
                              member.guild.channels.cache.find(channel => 
                                  channel.type === 0 && 
                                  channel.permissionsFor(member.guild.members.me).has('SEND_MESSAGES')
                              );
        
        if (!defaultChannel) return;

        const message = farewellMessages[Math.floor(Math.random() * farewellMessages.length)]
                       .replace('{user}', member.user.tag);

        const embed = new EmbedBuilder()
            .setTitle('👋 Użytkownik opuścił serwer')
            .setDescription(message)
            .setColor(config.colors.warning)
            .setTimestamp();

        await defaultChannel.send({ embeds: [embed] });
        logger.log(`Wysłano pożegnanie dla ${member.user.tag}`);

    } catch (error) {
        logger.error('Błąd podczas wysyłania pożegnania:', error);
    }
}

/**
 * Wysyła losową wiadomość na kanał
 */
async function sendRandomMessage(client) {
    try {
        // Wybierz losowy serwer gdzie bot jest obecny
        const guilds = client.guilds.cache.filter(guild => guild.available);
        if (guilds.size === 0) return;

        const randomGuild = guilds.random();
        const textChannels = randomGuild.channels.cache.filter(channel => 
            channel.type === 0 && 
            channel.permissionsFor(randomGuild.members.me).has('SEND_MESSAGES')
        );
        
        if (textChannels.size === 0) return;
        const randomChannel = textChannels.random();

        const message = randomMessages[Math.floor(Math.random() * randomMessages.length)];
        
        // 20% szans na dodanie frazy o Wólce
        const finalMessage = Math.random() < 0.2 ? 
            `${message}\n\n*${wolkaPhases[Math.floor(Math.random() * wolkaPhases.length)]}*` : 
            message;

        await randomChannel.send(finalMessage);
        logger.log(`Wysłano losową wiadomość na ${randomGuild.name}/${randomChannel.name}`);

    } catch (error) {
        logger.error('Błąd podczas wysyłania losowej wiadomości:', error);
    }
}

/**
 * Taguje losowego użytkownika z wiadomością
 */
async function pingRandomUser(client) {
    try {
        // Wybierz losowy serwer gdzie bot jest obecny
        const guilds = client.guilds.cache.filter(guild => guild.available);
        if (guilds.size === 0) return;

        const randomGuild = guilds.random();
        const textChannels = randomGuild.channels.cache.filter(channel => 
            channel.type === 0 && 
            channel.permissionsFor(randomGuild.members.me).has('SEND_MESSAGES')
        );
        
        if (textChannels.size === 0) return;
        const randomChannel = textChannels.random();

        // Wybierz losowego użytkownika (nie bota)
        const members = randomGuild.members.cache.filter(member => 
            !member.user.bot && 
            member.presence?.status !== 'offline'
        );
        
        if (members.size === 0) return;
        const randomMember = members.random();

        const message = randomPingMessages[Math.floor(Math.random() * randomPingMessages.length)]
                       .replace('{user}', `<@${randomMember.user.id}>`);

        await randomChannel.send(message);
        logger.log(`Oznaczono ${randomMember.user.tag} na ${randomGuild.name}/${randomChannel.name}`);

    } catch (error) {
        logger.error('Błąd podczas oznaczania użytkownika:', error);
    }
}

/**
 * Uruchamia system automatycznych wiadomości
 */
function startAutoMessages(client) {
    // Losowe wiadomości co 2-6 godzin
    setInterval(() => {
        if (Math.random() < 0.3) { // 30% szans
            sendRandomMessage(client);
        }
    }, 2 * 60 * 60 * 1000); // 2 godziny

    // Losowe pingowanie co 3-8 godzin
    setInterval(() => {
        if (Math.random() < 0.2) { // 20% szans
            pingRandomUser(client);
        }
    }, 3 * 60 * 60 * 1000); // 3 godziny

    logger.log('System automatycznych wiadomości uruchomiony');
}

module.exports = {
    sendWelcomeMessage,
    sendFarewellMessage,
    sendRandomMessage,
    pingRandomUser,
    startAutoMessages
};