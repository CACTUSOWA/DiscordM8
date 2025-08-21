require('dotenv').config();

module.exports = {
    token: process.env.DISCORD_TOKEN,
    geminiApiKey: process.env.GEMINI_API_KEY,
    uptimeRobotApiKey: process.env.UPTIMEROBOT_API_KEY || 'm801180659-7f635eedeec2cc49829088eb',
    prefix: '.',
    
    // Kolory dla embedów
    colors: {
        success: 0x00FF00,
        error: 0xFF0000,
        warning: 0xFFFF00,
        info: 0x0099FF
    },
    
    // Ustawienia moderacji
    moderation: {
        maxClearMessages: 100,
        defaultMuteTime: 10 * 60 * 1000, // 10 minut w milisekundach
        maxMuteTime: 24 * 60 * 60 * 1000 // 24 godziny w milisekundach
    }
};
