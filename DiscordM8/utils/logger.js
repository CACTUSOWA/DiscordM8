/**
 * Prosty system logowania z polskimi komunikatami
 */

const LOG_LEVELS = {
    ERROR: '❌',
    WARN: '⚠️',
    INFO: 'ℹ️',
    SUCCESS: '✅',
    DEBUG: '🔧'
};

function formatTimestamp() {
    return new Date().toLocaleString('pl-PL', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function log(message, level = 'INFO') {
    const timestamp = formatTimestamp();
    const emoji = LOG_LEVELS[level] || 'ℹ️';
    const logMessage = `[${timestamp}] ${emoji} ${message}`;
    
    console.log(logMessage);
}

function error(message, error = null) {
    log(`BŁĄD: ${message}`, 'ERROR');
    if (error) {
        console.error(error);
    }
}

function warn(message) {
    log(`OSTRZEŻENIE: ${message}`, 'WARN');
}

function info(message) {
    log(message, 'INFO');
}

function success(message) {
    log(message, 'SUCCESS');
}

function debug(message) {
    if (process.env.NODE_ENV === 'development') {
        log(`DEBUG: ${message}`, 'DEBUG');
    }
}

// Funkcja do logowania szczegółów komendy
function logCommand(commandName, username, guildName = 'DM') {
    log(`Komenda "${commandName}" wykonana przez ${username} na ${guildName}`, 'INFO');
}

// Funkcja do logowania błędów API
function logApiError(apiName, error) {
    error(`Błąd API ${apiName}:`, error);
}

// Funkcja do logowania aktywności AI
function logAIInteraction(username, prompt, response) {
    debug(`AI Interakcja - Użytkownik: ${username} | Pytanie: ${prompt.substring(0, 50)}... | Odpowiedź: ${response.substring(0, 50)}...`);
}

module.exports = {
    log,
    error,
    warn,
    info,
    success,
    debug,
    logCommand,
    logApiError,
    logAIInteraction
};
