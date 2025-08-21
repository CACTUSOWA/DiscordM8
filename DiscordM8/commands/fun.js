const { EmbedBuilder } = require('discord.js');
const config = require('../config');
const logger = require('../utils/logger');

// Losowe fakty po polsku
const randomFacts = [
    "🐙 Ośmiornice mają trzy serca i niebieską krew!",
    "🦆 Kaczki mogą spać z jednym otwartym okiem.",
    "🍯 Miód nigdy się nie psuje - znaleziono jadalne słoiki miodu sprzed 3000 lat!",
    "🐧 Pingwiny mogą skakać do 3 metrów w wysokość.",
    "🦋 Motyle próbują smaku nogami.",
    "🐨 Koale śpią nawet 22 godziny dziennie.",
    "🌙 Księżyc oddala się od Ziemi o 3,8 cm rocznie.",
    "🎯 Jedna porcja nutelli jest produkowana co 2,5 sekundy na świecie.",
    "🐘 Słonie potrafią rozpoznawać się w lustrze.",
    "🦒 Żyrafy mają taki sam język jak ludzie - różowy!"
];

// Cytaty motywacyjne po polsku
const motivationalQuotes = [
    "💪 \"Nie ma rzeczy niemożliwych, są tylko ludzie, którzy się poddają.\"",
    "🌟 \"Każdy dzień to nowa szansa na osiągnięcie czegoś wielkiego.\"",
    "🚀 \"Sukces to nie przypadek. To ciężka praca, determinacja i uczenie się.\"",
    "🎯 \"Cel bez planu to tylko życzenie.\"",
    "⭐ \"Nie czekaj na idealny moment. Zacznij tam gdzie jesteś.\"",
    "🔥 \"Największe zwycięstwa przychodzą po najtrudniejszych walkach.\"",
    "🌈 \"Po każdej burzy zawsze wychodzi słońce.\"",
    "💎 \"Diament to kawałek węgla, który dobrze radził sobie pod naciskiem.\"",
    "🎪 \"Życie to nie próba kostiumowa. To jest twój spektakl - graj główną rolę!\"",
    "🌱 \"Wielkie dęby wyrastają z małych żołędzi.\""
];

// Żarty programistyczne po polsku
const programmerJokes = [
    "👨‍💻 Dlaczego programiści preferują ciemny tryb? Bo światło przyciąga błędy!",
    "🐛 \"99 małych bugów w kodzie, 99 małych bugów! Weź jeden, napraw go... 127 bugów w kodzie.\"",
    "☕ Programista bez kawy to jak komputer bez prądu - nic nie działa.",
    "🔄 \"To nie bug, to feature!\" - każdy programista kiedyś",
    "💾 Dlaczego programiści mylą Halloween z Bożym Narodzeniem? Bo 31 OCT = 25 DEC!",
    "🖱️ Istnieją tylko 10 typów ludzi: ci którzy rozumieją system binarny i ci którzy nie.",
    "⌨️ Pierwsza zasada programowania: Jeśli działa, nie ruszaj tego!",
    "🖥️ \"Działa na moim komputerze\" - najsłynniejsze ostatnie słowa programisty.",
    "📱 Jak nazywa się programista, który nie pije kawy? Niedziałający!",
    "🔨 Jeśli jedynym narzędziem jakie masz to młotek, każdy problem wygląda jak gwóźdź."
];

async function randomFact(message) {
    const fact = randomFacts[Math.floor(Math.random() * randomFacts.length)];
    
    const embed = new EmbedBuilder()
        .setTitle('🎲 Losowy Fakt')
        .setDescription(fact)
        .setColor(config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Wysłano losowy fakt dla ${message.author.tag}`);
}

async function motivationalQuote(message) {
    const quote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
    
    const embed = new EmbedBuilder()
        .setTitle('✨ Motywacja Dnia')
        .setDescription(quote)
        .setColor(config.colors.success)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Wysłano cytat motywacyjny dla ${message.author.tag}`);
}

async function programmerJoke(message) {
    const joke = programmerJokes[Math.floor(Math.random() * programmerJokes.length)];
    
    const embed = new EmbedBuilder()
        .setTitle('😄 Żart Programisty')
        .setDescription(joke)
        .setColor(config.colors.warning)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Wysłano żart programisty dla ${message.author.tag}`);
}

async function coinFlip(message) {
    const result = Math.random() < 0.5 ? 'Orzeł' : 'Reszka';
    const emoji = result === 'Orzeł' ? '🦅' : '🪙';
    
    const embed = new EmbedBuilder()
        .setTitle('🪙 Rzut Monetą')
        .setDescription(`${emoji} **${result}**!`)
        .setColor(config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Rzut monetą dla ${message.author.tag}: ${result}`);
}

async function diceRoll(message, args) {
    let sides = 6;
    if (args.length > 0) {
        const inputSides = parseInt(args[0]);
        if (inputSides > 0 && inputSides <= 100) {
            sides = inputSides;
        }
    }
    
    const result = Math.floor(Math.random() * sides) + 1;
    
    const embed = new EmbedBuilder()
        .setTitle('🎲 Rzut Kostką')
        .setDescription(`Kostka ${sides}-ścienna: **${result}**`)
        .setColor(config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Rzut kostką dla ${message.author.tag}: ${result} (${sides} stron)`);
}

async function magic8ball(message, args) {
    if (args.length === 0) {
        return message.reply('❌ Zadaj pytanie magicznej kuli! Przykład: `.8ball Czy będzie dziś ładna pogoda?`');
    }
    
    const responses = [
        '🔮 Zdecydowanie tak!',
        '🔮 Prawdopodobnie tak.',
        '🔮 Wszystko wskazuje na to, że tak.',
        '🔮 Tak, bez wątpienia.',
        '🔮 Możesz na to liczyć.',
        '🔮 Moja odpowiedź to tak.',
        '🔮 Najprawdopodobniej.',
        '🔮 Wygląda dobrze.',
        '🔮 Nie jestem pewien, spytaj ponownie.',
        '🔮 Odpowiedź jest niejasna.',
        '🔮 Skoncentruj się i zadaj pytanie ponownie.',
        '🔮 Lepiej nie mówić teraz.',
        '🔮 Nie mogę tego przewidzieć.',
        '🔮 Nie licz na to.',
        '🔮 Moja odpowiedź to nie.',
        '🔮 Moje źródła mówią nie.',
        '🔮 Wygląda niepomyślnie.',
        '🔮 Bardzo wątpliwe.'
    ];
    
    const question = args.join(' ');
    const answer = responses[Math.floor(Math.random() * responses.length)];
    
    const embed = new EmbedBuilder()
        .setTitle('🔮 Magiczna Kula')
        .addFields([
            { name: 'Pytanie:', value: question, inline: false },
            { name: 'Odpowiedź:', value: answer, inline: false }
        ])
        .setColor(config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Magiczna kula dla ${message.author.tag}: "${question}" -> "${answer}"`);
}

async function userInfo(message, args) {
    let target = message.mentions.members.first() || message.member;
    
    if (args.length > 0 && !message.mentions.members.first()) {
        // Próbuj znaleźć użytkownika po nazwie
        const username = args.join(' ').toLowerCase();
        target = message.guild.members.cache.find(member => 
            member.user.username.toLowerCase().includes(username) ||
            member.displayName.toLowerCase().includes(username)
        ) || target;
    }
    
    const embed = new EmbedBuilder()
        .setTitle(`👤 Informacje o ${target.displayName}`)
        .setThumbnail(target.user.displayAvatarURL())
        .addFields([
            { name: 'Nazwa użytkownika', value: target.user.tag, inline: true },
            { name: 'ID', value: target.user.id, inline: true },
            { name: 'Status', value: target.presence?.status || 'Offline', inline: true },
            { name: 'Dołączył na serwer', value: target.joinedAt ? target.joinedAt.toLocaleDateString('pl-PL') : 'Nieznana data', inline: true },
            { name: 'Konto utworzone', value: target.user.createdAt.toLocaleDateString('pl-PL'), inline: true },
            { name: 'Role', value: target.roles.cache.filter(role => role.name !== '@everyone').map(role => role.name).join(', ') || 'Brak ról', inline: false }
        ])
        .setColor(target.displayHexColor || config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Info o użytkowniku dla ${message.author.tag}: ${target.user.tag}`);
}

async function serverInfo(message) {
    const guild = message.guild;
    
    const embed = new EmbedBuilder()
        .setTitle(`🏠 Informacje o ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields([
            { name: 'Właściciel', value: `<@${guild.ownerId}>`, inline: true },
            { name: 'Członkowie', value: guild.memberCount.toString(), inline: true },
            { name: 'Utworzony', value: guild.createdAt.toLocaleDateString('pl-PL'), inline: true },
            { name: 'Kanały tekstowe', value: guild.channels.cache.filter(channel => channel.type === 0).size.toString(), inline: true },
            { name: 'Kanały głosowe', value: guild.channels.cache.filter(channel => channel.type === 2).size.toString(), inline: true },
            { name: 'Role', value: guild.roles.cache.size.toString(), inline: true },
            { name: 'Poziom weryfikacji', value: guild.verificationLevel.toString(), inline: true },
            { name: 'Emoji', value: guild.emojis.cache.size.toString(), inline: true }
        ])
        .setColor(config.colors.info)
        .setTimestamp();
    
    await message.reply({ embeds: [embed] });
    logger.log(`Info o serwerze dla ${message.author.tag}: ${guild.name}`);
}

module.exports = {
    randomFact,
    motivationalQuote,
    programmerJoke,
    coinFlip,
    diceRoll,
    magic8ball,
    userInfo,
    serverInfo
};