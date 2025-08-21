const keepAlive = require('./keep_alive.js');
keepAlive();
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Jestem online! 🤖');
});

app.listen(port, () => {
  console.log(`Serwer nasłuchuje na porcie ${port}`);
});

// --- PONIŻEJ DODAJ KOD SWOJEGO BOTA ---

const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const config = require("./config");
const moderationCommands = require("./commands/moderation");
const voiceCommands = require("./commands/voice");
const funCommands = require("./commands/fun");
const aiService = require("./services/ai");
const uptimeService = require("./services/uptime");
const autoMessages = require("./services/autoMessages");
const logger = require("./utils/logger");

// Utworzenie klienta Discord z niezbędnymi intencjami
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildMembers
    ]
});

// Mapa do przechowywania kontekstu rozmów
const conversationContexts = new Map();

client.once("ready", () => {
    logger.log(`✅ Bot ${client.user.tag} jest gotowy do działania!`);
    client.user.setActivity("Rozmawiam po polsku | .help", { type: "PLAYING" });

    // Uruchom system automatycznych wiadomości
    autoMessages.startAutoMessages(client);

    // Uruchom auto-leave dla kanałów głosowych
    voiceCommands.setupAutoLeave(client);
});

// Event dla nowych użytkowników
client.on("guildMemberAdd", async (member) => {
    logger.log(
        `Nowy użytkownik dołączył: ${member.user.tag} na ${member.guild.name}`,
    );
    await autoMessages.sendWelcomeMessage(member);
});

// Event dla opuszczających użytkowników
client.on("guildMemberRemove", async (member) => {
    logger.log(
        `Użytkownik opuścił serwer: ${member.user.tag} z ${member.guild.name}`,
    );
    await autoMessages.sendFarewellMessage(member);
});

client.on("messageCreate", async (message) => {
    // Ignoruj wiadomości od botów
    if (message.author.bot) return;

    try {
        // Obsługa komend z prefiksem "."
        if (message.content.startsWith(config.prefix)) {
            await handleCommand(message);
            return;
        }

        // Sprawdź czy bot został wspomniany lub czy to wiadomość prywatna
        const isMentioned = message.mentions.has(client.user);
        const isDM = message.channel.type === 1; // DM channel type

        if (isMentioned || isDM) {
            await handleAIConversation(message);
        }
    } catch (error) {
        logger.error("Błąd podczas przetwarzania wiadomości:", error);
        message.reply(
            "❌ Wystąpił błąd podczas przetwarzania Twojej wiadomości. Spróbuj ponownie.",
        );
    }
});

async function handleCommand(message) {
    const args = message.content.slice(config.prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    logger.log(`Komenda wykonana: ${commandName} przez ${message.author.tag}`);

    switch (commandName) {
        case "help":
        case "pomoc":
            await sendHelpMessage(message);
            break;

        case "ping":
            const ping = Date.now() - message.createdTimestamp;
            await message.reply(
                `🏓 Pong! Opóźnienie: ${ping}ms | API: ${Math.round(client.ws.ping)}ms`,
            );
            break;

        case "uptime":
            await handleUptimeCommand(message, args);
            break;

        case "mute":
            await moderationCommands.mute(message, args);
            break;

        case "unmute":
            await moderationCommands.unmute(message, args);
            break;

        case "kick":
            await moderationCommands.kick(message, args);
            break;

        case "ban":
            await moderationCommands.ban(message, args);
            break;

        case "unban":
            await moderationCommands.unban(message, args);
            break;

        case "clear":
        case "czysć":
            await moderationCommands.clear(message, args);
            break;

        // Komendy głosowe
        case "join":
        case "dolacz":
            await voiceCommands.joinChannel(message, args);
            break;

        case "leave":
        case "wyjdz":
            await voiceCommands.leaveChannel(message);
            break;

        case "voice":
        case "glos":
            await voiceCommands.voiceStatus(message);
            break;

        // Komendy rozrywkowe
        case "fakt":
        case "fact":
            await funCommands.randomFact(message);
            break;

        case "motywacja":
        case "motivation":
            await funCommands.motivationalQuote(message);
            break;

        case "zart":
        case "joke":
            await funCommands.programmerJoke(message);
            break;

        case "moneta":
        case "coin":
            await funCommands.coinFlip(message);
            break;

        case "kostka":
        case "dice":
            await funCommands.diceRoll(message, args);
            break;

        case "8ball":
        case "kula":
            await funCommands.magic8ball(message, args);
            break;

        case "userinfo":
        case "user":
            await funCommands.userInfo(message, args);
            break;

        case "serverinfo":
        case "server":
            await funCommands.serverInfo(message);
            break;

        default:
            await message.reply(
                `❌ Nieznana komenda: \`${commandName}\`. Użyj \`.pomoc\` aby zobaczyć dostępne komendy.`,
            );
    }
}

async function handleAIConversation(message) {
    const userId = message.author.id;
    const channelId = message.channel.id;
    const contextKey = `${userId}-${channelId}`;

    // Pokaż, że bot pisze
    await message.channel.sendTyping();

    // Pobierz lub stwórz kontekst rozmowy
    if (!conversationContexts.has(contextKey)) {
        conversationContexts.set(contextKey, []);
    }

    const context = conversationContexts.get(contextKey);

    // Dodaj wiadomość użytkownika do kontekstu
    const cleanContent = message.content.replace(/<@!?\d+>/g, "").trim();
    context.push({
        role: "user",
        content: cleanContent,
    });

    // Ogranicz kontekst do ostatnich 10 wiadomości
    if (context.length > 10) {
        context.splice(0, context.length - 10);
    }

    try {
        const response = await aiService.generateResponse(
            context,
            message.author.username,
        );

        // Dodaj odpowiedź bota do kontekstu
        context.push({
            role: "assistant",
            content: response,
        });

        await message.reply(response);
        logger.log(`AI odpowiedział użytkownikowi ${message.author.tag}`);
    } catch (error) {
        logger.error("Błąd AI:", error);
        await message.reply(
            "❌ Przepraszam, mam problem z generowaniem odpowiedzi. Spróbuj ponownie za chwilę.",
        );
    }
}

async function handleUptimeCommand(message, args) {
    if (args.length === 0) {
        await message.reply(
            "❌ Podaj URL strony do sprawdzenia. Przykład: `.uptime https://google.com`",
        );
        return;
    }

    const url = args[0];
    await message.channel.sendTyping();

    try {
        const monitors = await uptimeService.getMonitors();
        const monitor = monitors.find((m) =>
            m.url.includes(url.replace("https://", "").replace("http://", "")),
        );

        if (monitor) {
            const embed = new EmbedBuilder()
                .setTitle("📊 Status Monitora")
                .setColor(monitor.status === 2 ? 0x00ff00 : 0xff0000)
                .addFields([
                    {
                        name: "Nazwa",
                        value: monitor.friendly_name,
                        inline: true,
                    },
                    { name: "URL", value: monitor.url, inline: true },
                    {
                        name: "Status",
                        value:
                            monitor.status === 2 ? "🟢 Online" : "🔴 Offline",
                        inline: true,
                    },
                    {
                        name: "Uptime (30 dni)",
                        value: `${monitor.all_time_uptime_ratio}%`,
                        inline: true,
                    },
                    {
                        name: "Typ",
                        value: uptimeService.getMonitorType(monitor.type),
                        inline: true,
                    },
                ])
                .setTimestamp();

            await message.reply({ embeds: [embed] });
        } else {
            await message.reply(`❌ Nie znaleziono monitora dla URL: ${url}`);
        }
    } catch (error) {
        logger.error("Błąd UptimeRobot:", error);
        await message.reply("❌ Błąd podczas pobierania danych z UptimeRobot.");
    }
}

async function sendHelpMessage(message) {
    const embed = new EmbedBuilder()
        .setTitle("🤖 Pomoc - Lista Komend")
        .setColor(0x0099ff)
        .setDescription("Oto wszystkie dostępne komendy:")
        .addFields([
            {
                name: "💬 Rozmowa z AI",
                value: "Po prostu napisz do mnie lub oznacz mnie (@bot) - odpowiem inteligentnie po polsku!",
                inline: false,
            },
            {
                name: "🔧 Podstawowe Komendy",
                value: "`.ping` - Sprawdź opóźnienie\n`.uptime <url>` - Sprawdź status strony\n`.pomoc` - Pokaż tę wiadomość",
                inline: false,
            },
            {
                name: "⚖️ Komendy Moderacyjne",
                value: "`.mute <@użytkownik> <czas>` - Wycisz użytkownika\n`.unmute <@użytkownik>` - Odcisz użytkownika\n`.kick <@użytkownik> [powód]` - Wyrzuć użytkownika\n`.ban <@użytkownik> [powód]` - Zbanuj użytkownika\n`.unban <ID użytkownika>` - Odbanuj użytkownika\n`.clear <ilość>` - Usuń wiadomości",
                inline: false,
            },
            {
                name: "🔊 Komendy Głosowe",
                value: "`.join` - Dołącz na kanał głosowy\n`.leave` - Opuść kanał głosowy\n`.voice` - Status kanału głosowego",
                inline: false,
            },
            {
                name: "🎮 Komendy Rozrywkowe",
                value: "`.fakt` - Losowy fakt\n`.motywacja` - Cytat motywacyjny\n`.zart` - Żart programisty\n`.moneta` - Rzut monetą\n`.kostka [strony]` - Rzut kostką\n`.8ball <pytanie>` - Magiczna kula\n`.userinfo [@user]` - Info o użytkowniku\n`.serverinfo` - Info o serwerze",
                inline: false,
            },
            {
                name: "📊 UptimeRobot",
                value: "Używam API UptimeRobot do monitorowania stron internetowych.",
                inline: false,
            },
        ])
        .setFooter({ text: "Bot stworzony w pełni po polsku!" })
        .setTimestamp();

    await message.reply({ embeds: [embed] });
}

// Obsługa błędów
client.on("error", (error) => {
    logger.error("Błąd klienta Discord:", error);
});

process.on("unhandledRejection", (error) => {
    logger.error("Nieobsłużone odrzucenie Promise:", error);
});

// Uruchomienie bota
client.login(config.token);
