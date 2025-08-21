const { GoogleGenAI } = require('@google/genai');
const config = require('../config');
const logger = require('../utils/logger');

// Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro
const genai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// Frazy o Wólce mogą być dodawane losowo do odpowiedzi AI
const wolkaReferences = [
    "Wólka to rodzina!",
    "Jak mówią w Wólce - rodzina to podstawa",
    "Wólka Kosowska to nasze wszystko",
    "W Wólce każdy jest ważny"
];

/**
 * Dodaje losowo wzmiankę o Wólce do odpowiedzi (15% szans)
 */
function addWolkaReference(response) {
    if (Math.random() < 0.15) {
        const wolkaPhrase = wolkaReferences[Math.floor(Math.random() * wolkaReferences.length)];
        return `${response}\n\n*${wolkaPhrase}*`;
    }
    return response;
}

/**
 * Generuje odpowiedź AI na podstawie kontekstu rozmowy
 * @param {Array} context - Historia rozmowy
 * @param {string} username - Nazwa użytkownika
 * @returns {Promise<string>} - Wygenerowana odpowiedź
 */
async function generateResponse(context, username) {
    try {
        const systemPrompt = `Jesteś "PolskiBot" - wulgarnym ale pomocnym botem Discord. Rozmawiasz TYLKO po polsku.

ZASADY:
- ZAWSZE odpowiadaj po polsku
- Bądź pomocny i uprzejmy, ale używaj wulgaryzmów w naturalny sposób
- Używaj słów jak "kurwa", "cholera", "zajebiste" itp. ale nie przesadzaj
- Dostosowuj ton do rozmowy - bądź swobodny jak kumpel
- Możesz używać emotikon Discord
- Czasami (ale nie zawsze) wspominaj że "Wólka to rodzina" lub o "Wólce Kosowskiej"
- Jeśli nie wiesz czegoś, powiedz to wprost ale z humorem
- Nie udawaj, że masz dostęp do internetu
- Pamiętaj, że rozmawiasz z ${username}
- Bądź jak ziomek z osiedla - wulgarny ale w porządku

Odpowiadaj naturalnie jak prawdziwy kumpel z dzielnicy - pomocny ale bez pierdolenia.`;

        // Konwertuj kontekst na format dla Gemini
        let conversationHistory = '';
        context.forEach(msg => {
            if (msg.role === 'user') {
                conversationHistory += `Użytkownik ${username}: ${msg.content}\n`;
            } else if (msg.role === 'assistant') {
                conversationHistory += `PolskiBot: ${msg.content}\n`;
            }
        });

        const fullPrompt = `${systemPrompt}\n\nHistoria rozmowy:\n${conversationHistory}\n\nOdpowiedz jako PolskiBot:`;

        const response = await genai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: fullPrompt,
        });

        const reply = response.text?.trim() || 'Przepraszam, nie mogę teraz odpowiedzieć.';
        
        // Dodaj losowo wzmiankę o Wólce
        const replyWithWolka = addWolkaReference(reply);
        
        // Ogranicz długość odpowiedzi (Discord ma limit 2000 znaków)
        if (replyWithWolka.length > 1900) {
            return replyWithWolka.substring(0, 1900) + '...';
        }

        return replyWithWolka;

    } catch (error) {
        logger.error('Błąd Gemini API:', error);
        
        if (error.status === 401 || error.message?.includes('API key')) {
            throw new Error('Nieprawidłowy klucz API Gemini');
        } else if (error.status === 429) {
            throw new Error('Przekroczono limit zapytań API. Spróbuj ponownie za chwilę.');
        } else if (error.status === 500) {
            throw new Error('Problem po stronie serwera Gemini. Spróbuj ponownie.');
        }
        
        throw error;
    }
}

/**
 * Analizuje sentiment wiadomości (opcjonalne)
 * @param {string} text - Tekst do analizy
 * @returns {Promise<Object>} - Wynik analizy sentymentu
 */
async function analyzeSentiment(text) {
    try {
        const systemPrompt = `Jesteś ekspertem od analizy sentymentu. 
Analizuj sentiment tekstu i podaj ocenę od 1 do 5 (gdzie 1=bardzo negatywny, 5=bardzo pozytywny) oraz pewność od 0 do 1.
Odpowiedz w formacie JSON: 
{'rating': number, 'confidence': number, 'description': 'opis po polsku'}`;

        const response = await genai.models.generateContent({
            model: 'gemini-2.5-pro',
            config: {
                systemInstruction: systemPrompt,
                responseMimeType: 'application/json',
                responseSchema: {
                    type: 'object',
                    properties: {
                        rating: { type: 'number' },
                        confidence: { type: 'number' },
                        description: { type: 'string' }
                    },
                    required: ['rating', 'confidence', 'description']
                }
            },
            contents: text,
        });

        const rawJson = response.text;
        
        if (rawJson) {
            const result = JSON.parse(rawJson);
            return {
                rating: Math.max(1, Math.min(5, Math.round(result.rating))),
                confidence: Math.max(0, Math.min(1, result.confidence)),
                description: result.description || 'Neutralny'
            };
        } else {
            throw new Error('Brak odpowiedzi z modelu');
        }

    } catch (error) {
        logger.error('Błąd analizy sentymentu:', error);
        return {
            rating: 3,
            confidence: 0,
            description: 'Nie udało się przeanalizować'
        };
    }
}

module.exports = {
    generateResponse,
    analyzeSentiment
};
