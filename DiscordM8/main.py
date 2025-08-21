import discord
from discord.ext import commands, tasks
import asyncio
import os
import random
import json
import aiohttp
from datetime import datetime
from google import genai
from google.genai import types
import logging
from dotenv import load_dotenv

# Załaduj zmienne środowiskowe
load_dotenv()

# Konfiguracja logowania
logging.basicConfig(
    level=logging.INFO,
    format='[%(asctime)s] %(levelname)s: %(message)s',
    datefmt='%d.%m.%Y, %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Konfiguracja
TOKEN = os.getenv('DISCORD_TOKEN')
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
UPTIMEROBOT_API_KEY = os.getenv('UPTIMEROBOT_API_KEY', 'm801180659-7f635eedeec2cc49829088eb')

# Bot setup
intents = discord.Intents.default()
intents.message_content = True
intents.members = True
intents.voice_states = True

bot = commands.Bot(command_prefix='.', intents=intents)

# Gemini AI setup
genai_client = genai.Client(api_key=GEMINI_API_KEY)

# Przechowywanie kontekstu rozmów
conversation_contexts = {}

# Połączenia głosowe
voice_connections = {}

# --- DANE DLA KOMEND ROZRYWKOWYCH ---
RANDOM_FACTS = [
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
]

MOTIVATIONAL_QUOTES = [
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
]

PROGRAMMER_JOKES = [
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
]

WELCOME_MESSAGES = [
    "Yo {user}! Witaj ziomek! Czuj się jak w domu 😎",
    "Ej {user}, nareszcie ktoś nowy! Jak tam?",
    "Cześć {user}! Fajnie że jesteś",
    "Hej {user}! Witamy w rodzinie",
    "Siema {user}! Wpadaj na czat",
    "O! {user} się pojawił. Siemka!",
    "Hej {user}! Zapraszam do rozmowy"
]

FAREWELL_MESSAGES = [
    "{user} spadł z serwera. No cóż...",
    "Pa pa {user}! Do zobaczenia",
    "Żegna {user}! Było miło",
    "{user} nas opuścił. Szkoda",
    "{user} się ulotnił. Może wróci",
    "Do widzenia {user}!",
    "{user} zniknął... bywaj!"
]

RANDOM_MESSAGES = [
    "Hej ziomki, co słychać?",
    "Nudzi mi się... ktoś chce pogadać?",
    "Wólka to naprawdę rodzina",
    "Jak tam dzisiaj? Ja sobie żyję",
    "Czasami myślę... a potem przypominam sobie że jestem botem",
    "Kawa czy herbata?",
    "Programowanie to czasem magia",
    "Pamiętajcie o backup'ach!",
    "Nie commitujcie bez testów!",
    "Co tam robicie?"
]

RANDOM_PING_MESSAGES = [
    "{user} jak tam dziś?",
    "{user} co porabiasz?",
    "{user} pamiętaj o kawie!",
    "{user} może przerwę?",
    "{user} hej! Pamiętaj - Wólka to rodzina",
    "{user} jak idzie projekt?",
    "{user} nie zapomnij commitować!",
    "{user} może jakiś meme?"
]

WOLKA_REFERENCES = [
    "Wólka to rodzina!",
    "Jak mówią w Wólce - rodzina to podstawa",
    "Wólka Kosowska to nasze wszystko",
    "W Wólce każdy jest ważny"
]

EIGHT_BALL_RESPONSES = [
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
]

# --- FUNKCJE AI ---
async def generate_ai_response(context, username):
    """Generuje odpowiedź AI za pomocą Gemini"""
    try:
        system_prompt = f"""Jesteś "PolskiBot" - wulgarnym ale pomocnym botem Discord. Rozmawiasz TYLKO po polsku.

ZASADY:
- ZAWSZE odpowiadaj po polsku
- Bądź pomocny i uprzejmy, ale używaj wulgaryzmów w naturalny sposób
- Używaj słów jak "kurwa", "cholera", "zajebiste" itp. ale nie przesadzaj
- Dostosowuj ton do rozmowy - bądź swobodny jak kumpel
- Możesz używać emotikon Discord
- Czasami (ale nie zawsze) wspominaj że "Wólka to rodzina" lub o "Wólce Kosowskiej"
- Jeśli nie wiesz czegoś, powiedz to wprost ale z humorem
- Nie udawaj, że masz dostęp do internetu
- Pamiętaj, że rozmawiasz z {username}
- Bądź jak ziomek z osiedla - wulgarny ale w porządku

Odpowiadaj naturalnie jak prawdziwy kumpel z dzielnicy - pomocny ale bez pierdolenia."""

        # Konwertuj kontekst na format dla Gemini
        conversation_history = ''
        for msg in context:
            if msg['role'] == 'user':
                conversation_history += f"Użytkownik {username}: {msg['content']}\n"
            elif msg['role'] == 'assistant':
                conversation_history += f"PolskiBot: {msg['content']}\n"

        full_prompt = f"{system_prompt}\n\nHistoria rozmowy:\n{conversation_history}\n\nOdpowiedz jako PolskiBot:"

        response = genai_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=full_prompt,
        )

        reply = response.text.strip() if response.text else 'Przepraszam, nie mogę teraz odpowiedzieć.'
        
        # Dodaj losowo wzmiankę o Wólce (15% szans)
        if random.random() < 0.15:
            wolka_phrase = random.choice(WOLKA_REFERENCES)
            reply = f"{reply}\n\n*{wolka_phrase}*"
        
        # Ogranicz długość odpowiedzi (Discord ma limit 2000 znaków)
        if len(reply) > 1900:
            reply = reply[:1900] + '...'

        return reply

    except Exception as e:
        logger.error(f'Błąd Gemini API: {e}')
        if 'API key' in str(e):
            raise Exception('Nieprawidłowy klucz API Gemini')
        elif '429' in str(e):
            raise Exception('Przekroczono limit zapytań API. Spróbuj ponownie za chwilę.')
        elif '500' in str(e):
            raise Exception('Problem po stronie serwera Gemini. Spróbuj ponownie.')
        raise e

# --- FUNKCJE UPTIMEROBOT ---
async def get_uptime_monitors():
    """Pobiera monitory z UptimeRobot API"""
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(
                'https://api.uptimerobot.com/v2/getMonitors',
                data={
                    'api_key': UPTIMEROBOT_API_KEY,
                    'format': 'json',
                    'logs': 1,
                    'all_time_uptime_ratio': 1,
                    'custom_uptime_ratios': '1-7-30'
                }
            ) as response:
                data = await response.json()
                
                if data.get('stat') != 'ok':
                    raise Exception(f"UptimeRobot API Error: {data.get('error', {}).get('message', 'Nieznany błąd')}")
                
                logger.info(f"Pobrano {len(data['monitors'])} monitorów z UptimeRobot")
                return data['monitors']
                
    except Exception as e:
        logger.error(f'Błąd UptimeRobot API: {e}')
        raise e

def get_monitor_type(monitor_type):
    """Konwertuje typ monitora na czytelny tekst"""
    types = {
        1: 'HTTP(s)',
        2: 'Słowo kluczowe',
        3: 'Ping',
        4: 'Port'
    }
    return types.get(monitor_type, 'Nieznany')

# --- EVENTY BOTA ---
@bot.event
async def on_ready():
    if bot.user:
        user_display = f'{bot.user.name}#{bot.user.discriminator}' if bot.user.discriminator else bot.user.name
        logger.info(f'✅ Bot {user_display} jest gotowy do działania!')
    else:
        logger.info('✅ Bot jest gotowy do działania!')
    await bot.change_presence(activity=discord.Game(name='Wólka to rodzina'))
    
    # Uruchom zadania w tle
    if not random_messages.is_running():
        random_messages.start()
    if not random_pings.is_running():
        random_pings.start()
    if not auto_leave_voice.is_running():
        auto_leave_voice.start()
    
    logger.info('System automatycznych wiadomości uruchomiony')

@bot.event
async def on_member_join(member):
    """Event dla nowych użytkowników"""
    logger.info(f'Nowy użytkownik dołączył: {member.name} na {member.guild.name}')
    
    # Znajdź kanał systemowy lub pierwszy dostępny kanał tekstowy
    channel = member.guild.system_channel
    if not channel:
        channel = discord.utils.find(lambda c: c.type == discord.ChannelType.text and 
                                              c.permissions_for(member.guild.me).send_messages, 
                                              member.guild.channels)
    
    if channel:
        message = random.choice(WELCOME_MESSAGES).format(user=member.mention)
        
        # 30% szans na dodanie frazy o Wólce
        if random.random() < 0.3:
            wolka_phrase = random.choice(WOLKA_REFERENCES)
            message = f"{message}\n\n*{wolka_phrase}*"
        
        embed = discord.Embed(
            title='🎉 Nowy użytkownik!',
            description=message,
            color=0x00FF00
        )
        embed.set_thumbnail(url=member.display_avatar.url)
        embed.timestamp = datetime.now()
        
        await channel.send(embed=embed)

@bot.event
async def on_member_remove(member):
    """Event dla opuszczających użytkowników"""
    logger.info(f'Użytkownik opuścił serwer: {member.name} z {member.guild.name}')
    
    # Znajdź kanał systemowy lub pierwszy dostępny kanał tekstowy
    channel = member.guild.system_channel
    if not channel:
        channel = discord.utils.find(lambda c: c.type == discord.ChannelType.text and 
                                              c.permissions_for(member.guild.me).send_messages, 
                                              member.guild.channels)
    
    if channel:
        message = random.choice(FAREWELL_MESSAGES).format(user=member.name)
        
        embed = discord.Embed(
            title='👋 Użytkownik opuścił serwer',
            description=message,
            color=0xFFFF00
        )
        embed.timestamp = datetime.now()
        
        await channel.send(embed=embed)

@bot.event
async def on_message(message):
    """Event dla wiadomości"""
    # Ignoruj wiadomości od botów
    if message.author.bot:
        return
    
    # Sprawdź czy bot został wspomniany lub czy to wiadomość prywatna
    is_mentioned = bot.user in message.mentions
    is_dm = isinstance(message.channel, discord.DMChannel)
    
    if is_mentioned or is_dm:
        await handle_ai_conversation(message)
    
    # Przetwórz komendy
    await bot.process_commands(message)

async def handle_ai_conversation(message):
    """Obsługuje rozmowę z AI"""
    user_id = message.author.id
    channel_id = message.channel.id
    context_key = f"{user_id}-{channel_id}"
    
    # Pokaż, że bot pisze
    async with message.channel.typing():
        # Pobierz lub stwórz kontekst rozmowy
        if context_key not in conversation_contexts:
            conversation_contexts[context_key] = []
        
        context = conversation_contexts[context_key]
        
        # Dodaj wiadomość użytkownika do kontekstu
        clean_content = message.content
        for mention in message.mentions:
            clean_content = clean_content.replace(f'<@{mention.id}>', '').replace(f'<@!{mention.id}>', '')
        clean_content = clean_content.strip()
        
        context.append({
            'role': 'user',
            'content': clean_content
        })
        
        # Ogranicz kontekst do ostatnich 10 wiadomości
        if len(context) > 10:
            context = context[-10:]
            conversation_contexts[context_key] = context
        
        try:
            response = await generate_ai_response(context, message.author.name)
            
            # Dodaj odpowiedź bota do kontekstu
            context.append({
                'role': 'assistant',
                'content': response
            })
            
            await message.reply(response)
            logger.info(f'AI odpowiedział użytkownikowi {message.author.name}')
            
        except Exception as e:
            logger.error(f'Błąd AI: {e}')
            await message.reply('❌ Przepraszam, mam problem z generowaniem odpowiedzi. Spróbuj ponownie za chwilę.')

# --- KOMENDY ---
@bot.command(name='pomoc')
async def help_command(ctx):
    """Komenda pomocy"""
    embed = discord.Embed(
        title='🤖 Pomoc - Lista Komend',
        description='Oto wszystkie dostępne komendy:',
        color=0x0099FF
    )
    
    embed.add_field(
        name='💬 Rozmowa z AI',
        value='Po prostu napisz do mnie lub oznacz mnie (@bot) - odpowiem inteligentnie po polsku!',
        inline=False
    )
    
    embed.add_field(
        name='🔧 Podstawowe Komendy',
        value='`.ping` - Sprawdź opóźnienie\n`.uptime <url>` - Sprawdź status strony\n`.pomoc` - Pokaż tę wiadomość',
        inline=False
    )
    
    embed.add_field(
        name='⚖️ Komendy Moderacyjne',
        value='`.mute <@użytkownik> <czas>` - Wycisz użytkownika\n`.unmute <@użytkownik>` - Odcisz użytkownika\n`.kick <@użytkownik> [powód]` - Wyrzuć użytkownika\n`.ban <@użytkownik> [powód]` - Zbanuj użytkownika\n`.unban <ID użytkownika>` - Odbanuj użytkownika\n`.clear <ilość>` - Usuń wiadomości',
        inline=False
    )
    
    embed.add_field(
        name='🔊 Komendy Głosowe',
        value='`.join` - Dołącz na kanał głosowy\n`.leave` - Opuść kanał głosowy\n`.voice` - Status kanału głosowego',
        inline=False
    )
    
    embed.add_field(
        name='🎮 Komendy Rozrywkowe',
        value='`.fakt` - Losowy fakt\n`.motywacja` - Cytat motywacyjny\n`.zart` - Żart programisty\n`.moneta` - Rzut monetą\n`.kostka [strony]` - Rzut kostką\n`.8ball <pytanie>` - Magiczna kula\n`.userinfo [@user]` - Info o użytkowniku\n`.serverinfo` - Info o serwerze',
        inline=False
    )
    
    embed.add_field(
        name='📊 UptimeRobot',
        value='Używam API UptimeRobot do monitorowania stron internetowych.',
        inline=False
    )
    
    embed.set_footer(text='Bot stworzony w pełni po polsku!')
    embed.timestamp = datetime.now()
    
    await ctx.reply(embed=embed)

@bot.command()
async def ping(ctx):
    """Sprawdź opóźnienie bota"""
    ping_time = round(bot.latency * 1000)
    await ctx.reply(f'🏓 Pong! Opóźnienie: {ping_time}ms')

# Dodaj komendy do bota
async def setup_bot():
    from commands import ModerationCog, FunCog, VoiceCog, UptimeCog
    await bot.add_cog(ModerationCog(bot))
    await bot.add_cog(FunCog(bot))
    await bot.add_cog(VoiceCog(bot))
    await bot.add_cog(UptimeCog(bot))

# --- AUTOMATYCZNE WIADOMOŚCI ---
@tasks.loop(hours=2)
async def random_messages():
    """Wysyła losowe wiadomości"""
    if random.random() < 0.3:  # 30% szans
        guilds = [guild for guild in bot.guilds if guild.member_count and guild.member_count > 0]
        if guilds:
            guild = random.choice(guilds)
            channels = [ch for ch in guild.text_channels if ch.permissions_for(guild.me).send_messages]
            if channels:
                channel = random.choice(channels)
                message = random.choice(RANDOM_MESSAGES)
                
                # 20% szans na dodanie frazy o Wólce
                if random.random() < 0.2:
                    wolka_phrase = random.choice(WOLKA_REFERENCES)
                    message = f"{message}\n\n*{wolka_phrase}*"
                
                try:
                    await channel.send(message)
                    logger.info(f'Wysłano losową wiadomość na {guild.name}/{channel.name}')
                except:
                    pass

@tasks.loop(hours=3)
async def random_pings():
    """Oznacza losowych użytkowników"""
    if random.random() < 0.2:  # 20% szans
        guilds = [guild for guild in bot.guilds if guild.member_count and guild.member_count > 0]
        if guilds:
            guild = random.choice(guilds)
            channels = [ch for ch in guild.text_channels if ch.permissions_for(guild.me).send_messages]
            if channels:
                channel = random.choice(channels)
                
                # Wybierz losowego użytkownika (nie bota)
                members = [m for m in guild.members if not m.bot and m.status != discord.Status.offline]
                if members:
                    member = random.choice(members)
                    message = random.choice(RANDOM_PING_MESSAGES).format(user=member.mention)
                    
                    try:
                        await channel.send(message)
                        logger.info(f'Oznaczono {member} na {guild.name}/{channel.name}')
                    except:
                        pass

@tasks.loop(minutes=1)
async def auto_leave_voice():
    """Automatyczne opuszczanie pustych kanałów głosowych"""
    for guild in bot.guilds:
        if guild.voice_client and guild.voice_client.channel:
            channel = guild.voice_client.channel
            # Bot opuszcza kanał tylko gdy jest sam (żadnych innych użytkowników)
            real_users = [m for m in channel.members if not m.bot]
            if len(real_users) == 0:
                try:
                    await guild.voice_client.disconnect(force=True)
                    logger.info(f'Auto-opuszczanie pustego kanału: {channel.name} (żadnych prawdziwych użytkowników)')
                except:
                    pass

# Uruchom bota
if __name__ == "__main__":
    if not TOKEN:
        logger.error("Brak DISCORD_TOKEN w zmiennych środowiskowych!")
        exit(1)
    
    asyncio.run(setup_bot())
    bot.run(TOKEN)