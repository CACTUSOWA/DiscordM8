# Dodatkowe komendy dla bota Discord

import discord
from discord.ext import commands
import random
import asyncio
import aiohttp
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

# --- KOMENDY MODERACYJNE ---
class ModerationCog(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @commands.command()
    @commands.has_permissions(moderate_members=True)
    async def mute(self, ctx, member: discord.Member, duration: int = 10, *, reason=None):
        """Wycisz użytkownika"""
        if member == ctx.author:
            return await ctx.reply('❌ Nie możesz wyciszyć samego siebie!')
        
        if member.guild_permissions.administrator:
            return await ctx.reply('❌ Nie można wyciszyć administratora!')
        
        # Konwertuj minuty na timedelta
        mute_duration = timedelta(minutes=min(duration, 1440))  # maksymalnie 24h
        
        try:
            await member.timeout(mute_duration, reason=f"Wyciszony przez {ctx.author}")
            
            embed = discord.Embed(
                title='🔇 Użytkownik Wyciszony',
                color=0xFFFF00
            )
            embed.add_field(name='Użytkownik', value=member.mention, inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.add_field(name='Czas', value=f'{duration} minut', inline=True)
            if reason:
                embed.add_field(name='Powód', value=reason, inline=False)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} wyciszył {member} na {duration} minut')
            
        except Exception as e:
            logger.error(f'Błąd podczas wyciszania: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas wyciszania użytkownika.')

    @commands.command()
    @commands.has_permissions(moderate_members=True)
    async def unmute(self, ctx, member: discord.Member):
        """Odcisz użytkownika"""
        try:
            await member.timeout(None, reason=f"Odciszony przez {ctx.author}")
            
            embed = discord.Embed(
                title='🔊 Użytkownik Odciszony',
                color=0x00FF00
            )
            embed.add_field(name='Użytkownik', value=member.mention, inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} odciszył {member}')
            
        except Exception as e:
            logger.error(f'Błąd podczas odciszania: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas odciszania użytkownika.')

    @commands.command()
    @commands.has_permissions(kick_members=True)
    async def kick(self, ctx, member: discord.Member, *, reason=None):
        """Wyrzuć użytkownika"""
        if member == ctx.author:
            return await ctx.reply('❌ Nie możesz wyrzucić samego siebie!')
        
        if not member.guild_permissions < ctx.author.guild_permissions:
            return await ctx.reply('❌ Nie możesz wyrzucić tego użytkownika (ma wyższe uprawnienia)!')
        
        reason = reason or "Nie podano powodu"
        
        try:
            await member.kick(reason=f"{reason} - przez {ctx.author}")
            
            embed = discord.Embed(
                title='👢 Użytkownik Wyrzucony',
                color=0xFFFF00
            )
            embed.add_field(name='Użytkownik', value=f"{member.name}#{member.discriminator}", inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.add_field(name='Powód', value=reason, inline=False)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} wyrzucił {member}. Powód: {reason}')
            
        except Exception as e:
            logger.error(f'Błąd podczas wyrzucania: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas wyrzucania użytkownika.')

    @commands.command()
    @commands.has_permissions(ban_members=True)
    async def ban(self, ctx, member: discord.Member, *, reason=None):
        """Zbanuj użytkownika"""
        if member == ctx.author:
            return await ctx.reply('❌ Nie możesz zbanować samego siebie!')
        
        if not member.guild_permissions < ctx.author.guild_permissions:
            return await ctx.reply('❌ Nie możesz zbanować tego użytkownika (ma wyższe uprawnienia)!')
        
        reason = reason or "Nie podano powodu"
        
        try:
            await member.ban(reason=f"{reason} - przez {ctx.author}", delete_message_days=7)
            
            embed = discord.Embed(
                title='🔨 Użytkownik Zbanowany',
                color=0xFF0000
            )
            embed.add_field(name='Użytkownik', value=f"{member.name}#{member.discriminator}", inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.add_field(name='Powód', value=reason, inline=False)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} zbanował {member}. Powód: {reason}')
            
        except Exception as e:
            logger.error(f'Błąd podczas banowania: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas banowania użytkownika.')

    @commands.command()
    @commands.has_permissions(ban_members=True)
    async def unban(self, ctx, user_id: int):
        """Odbanuj użytkownika"""
        try:
            user = await self.bot.fetch_user(user_id)
            await ctx.guild.unban(user, reason=f"Odbanowany przez {ctx.author}")
            
            embed = discord.Embed(
                title='✅ Użytkownik Odbanowany',
                color=0x00FF00
            )
            embed.add_field(name='Użytkownik', value=f"{user.name}#{user.discriminator}", inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} odbanował {user}')
            
        except discord.NotFound:
            await ctx.reply('❌ Użytkownik o podanym ID nie jest zbanowany!')
        except Exception as e:
            logger.error(f'Błąd podczas odbanowywania: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas odbanowywania użytkownika.')

    @commands.command(aliases=['czysć'])
    @commands.has_permissions(manage_messages=True)
    async def clear(self, ctx, amount: int):
        """Usuń wiadomości"""
        if amount <= 0 or amount > 100:
            return await ctx.reply('❌ Podaj liczbę między 1 a 100!')
        
        try:
            deleted = await ctx.channel.purge(limit=amount + 1)  # +1 bo usuwamy też komendę
            
            embed = discord.Embed(
                title='🧹 Wiadomości Usunięte',
                color=0x0099FF
            )
            embed.add_field(name='Ilość usuniętych', value=f'{len(deleted) - 1} wiadomości', inline=True)
            embed.add_field(name='Moderator', value=ctx.author.mention, inline=True)
            embed.timestamp = datetime.now()
            
            confirm_message = await ctx.send(embed=embed)
            
            # Usuń wiadomość potwierdzającą po 5 sekundach
            await asyncio.sleep(5)
            try:
                await confirm_message.delete()
            except:
                pass
                
            logger.info(f'{ctx.author} usunął {len(deleted) - 1} wiadomości')
            
        except Exception as e:
            logger.error(f'Błąd podczas usuwania wiadomości: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas usuwania wiadomości (mogą być starsze niż 14 dni).')

# --- KOMENDY ROZRYWKOWE ---
class FunCog(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @commands.command(aliases=['fact'])
    async def fakt(self, ctx):
        """Losowy ciekawy fakt"""
        fact = random.choice([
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
        ])
        
        embed = discord.Embed(
            title='🎲 Losowy Fakt',
            description=fact,
            color=0x0099FF
        )
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Wysłano losowy fakt dla {ctx.author}')

    @commands.command(aliases=['motivation'])
    async def motywacja(self, ctx):
        """Cytat motywacyjny"""
        quote = random.choice([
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
        ])
        
        embed = discord.Embed(
            title='✨ Motywacja Dnia',
            description=quote,
            color=0x00FF00
        )
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Wysłano cytat motywacyjny dla {ctx.author}')

    @commands.command(aliases=['joke'])
    async def zart(self, ctx):
        """Żart programisty"""
        joke = random.choice([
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
        ])
        
        embed = discord.Embed(
            title='😄 Żart Programisty',
            description=joke,
            color=0xFFFF00
        )
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Wysłano żart programisty dla {ctx.author}')

    @commands.command(aliases=['coin'])
    async def moneta(self, ctx):
        """Rzut monetą"""
        result = random.choice(['Orzeł', 'Reszka'])
        emoji = '🦅' if result == 'Orzeł' else '🪙'
        
        embed = discord.Embed(
            title='🪙 Rzut Monetą',
            description=f'{emoji} **{result}**!',
            color=0x0099FF
        )
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Rzut monetą dla {ctx.author}: {result}')

    @commands.command(aliases=['dice'])
    async def kostka(self, ctx, sides: int = 6):
        """Rzut kostką"""
        if sides <= 0 or sides > 100:
            sides = 6
        
        result = random.randint(1, sides)
        
        embed = discord.Embed(
            title='🎲 Rzut Kostką',
            description=f'Kostka {sides}-ścienna: **{result}**',
            color=0x0099FF
        )
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Rzut kostką dla {ctx.author}: {result} ({sides} stron)')

    @commands.command(aliases=['kula'])
    async def eightball(self, ctx, *, question=None):
        """Magiczna kula 8"""
        if not question:
            return await ctx.reply('❌ Zadaj pytanie magicznej kuli! Przykład: `.8ball Czy będzie dziś ładna pogoda?`')
        
        responses = [
            '🔮 Zdecydowanie tak!', '🔮 Prawdopodobnie tak.', '🔮 Wszystko wskazuje na to, że tak.',
            '🔮 Tak, bez wątpienia.', '🔮 Możesz na to liczyć.', '🔮 Moja odpowiedź to tak.',
            '🔮 Najprawdopodobniej.', '🔮 Wygląda dobrze.', '🔮 Nie jestem pewien, spytaj ponownie.',
            '🔮 Odpowiedź jest niejasna.', '🔮 Skoncentruj się i zadaj pytanie ponownie.',
            '🔮 Lepiej nie mówić teraz.', '🔮 Nie mogę tego przewidzieć.', '🔮 Nie licz na to.',
            '🔮 Moja odpowiedź to nie.', '🔮 Moje źródła mówią nie.', '🔮 Wygląda niepomyślnie.',
            '🔮 Bardzo wątpliwe.'
        ]
        
        answer = random.choice(responses)
        
        embed = discord.Embed(
            title='🔮 Magiczna Kula',
            color=0x0099FF
        )
        embed.add_field(name='Pytanie:', value=question, inline=False)
        embed.add_field(name='Odpowiedź:', value=answer, inline=False)
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Magiczna kula dla {ctx.author}: "{question}" -> "{answer}"')

    @commands.command(aliases=['user'])
    async def userinfo(self, ctx, member: discord.Member = None):
        """Informacje o użytkowniku"""
        if member is None:
            member = ctx.author
        
        embed = discord.Embed(
            title=f'👤 Informacje o {member.display_name}',
            color=member.color if member.color != discord.Color.default() else 0x0099FF
        )
        embed.set_thumbnail(url=member.display_avatar.url)
        embed.add_field(name='Nazwa użytkownika', value=f"{member.name}#{member.discriminator}", inline=True)
        embed.add_field(name='ID', value=member.id, inline=True)
        embed.add_field(name='Status', value=str(member.status).replace('dnd', 'Nie przeszkadzać'), inline=True)
        embed.add_field(name='Dołączył na serwer', value=member.joined_at.strftime('%d.%m.%Y') if member.joined_at else 'Nieznana data', inline=True)
        embed.add_field(name='Konto utworzone', value=member.created_at.strftime('%d.%m.%Y'), inline=True)
        
        roles = [role.name for role in member.roles if role.name != '@everyone']
        embed.add_field(name='Role', value=', '.join(roles) if roles else 'Brak ról', inline=False)
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Info o użytkowniku dla {ctx.author}: {member}')

    @commands.command(aliases=['server'])
    async def serverinfo(self, ctx):
        """Informacje o serwerze"""
        guild = ctx.guild
        
        embed = discord.Embed(
            title=f'🏠 Informacje o {guild.name}',
            color=0x0099FF
        )
        embed.set_thumbnail(url=guild.icon.url if guild.icon else None)
        embed.add_field(name='Właściciel', value=f'<@{guild.owner_id}>', inline=True)
        embed.add_field(name='Członkowie', value=guild.member_count, inline=True)
        embed.add_field(name='Utworzony', value=guild.created_at.strftime('%d.%m.%Y'), inline=True)
        
        text_channels = len([c for c in guild.channels if isinstance(c, discord.TextChannel)])
        voice_channels = len([c for c in guild.channels if isinstance(c, discord.VoiceChannel)])
        
        embed.add_field(name='Kanały tekstowe', value=text_channels, inline=True)
        embed.add_field(name='Kanały głosowe', value=voice_channels, inline=True)
        embed.add_field(name='Role', value=len(guild.roles), inline=True)
        embed.add_field(name='Poziom weryfikacji', value=str(guild.verification_level), inline=True)
        embed.add_field(name='Emoji', value=len(guild.emojis), inline=True)
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)
        logger.info(f'Info o serwerze dla {ctx.author}: {guild.name}')

# --- KOMENDY GŁOSOWE ---
class VoiceCog(commands.Cog):
    def __init__(self, bot):
        self.bot = bot
        self.voice_connections = {}

    @commands.command(aliases=['dolacz'])
    async def join(self, ctx):
        """Dołącz na kanał głosowy"""
        if not ctx.author.voice:
            return await ctx.reply('❌ Musisz być na kanale głosowym żeby mnie zaprosić!')
        
        channel = ctx.author.voice.channel
        
        # Sprawdź uprawnienia
        permissions = channel.permissions_for(ctx.guild.me)
        if not permissions.connect or not permissions.speak:
            return await ctx.reply('❌ Nie mam uprawnień do dołączenia na ten kanał głosowy!')
        
        try:
            # Rozłącz się z poprzedniego kanału jeśli jest połączony
            if ctx.guild.voice_client:
                await ctx.guild.voice_client.disconnect()
            
            voice_client = await channel.connect()
            self.voice_connections[ctx.guild.id] = voice_client
            
            embed = discord.Embed(
                title='🔊 Dołączyłem na kanał!',
                description=f'Jestem teraz na kanale **{channel.name}**',
                color=0x00FF00
            )
            embed.add_field(name='Kanał', value=channel.name, inline=True)
            embed.add_field(name='Użytkowników na kanale', value=len(channel.members), inline=True)
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} zaprosił bota na kanał {channel.name}')
            
        except Exception as e:
            logger.error(f'Błąd podczas dołączania na kanał głosowy: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas dołączania na kanał głosowy.')

    @commands.command(aliases=['wyjdz'])
    async def leave(self, ctx):
        """Opuść kanał głosowy"""
        if not ctx.guild.voice_client:
            return await ctx.reply('❌ Nie jestem obecnie na żadnym kanale głosowym!')
        
        try:
            await ctx.guild.voice_client.disconnect()
            if ctx.guild.id in self.voice_connections:
                del self.voice_connections[ctx.guild.id]
            
            embed = discord.Embed(
                title='👋 Opuściłem kanał',
                description='Do zobaczenia!',
                color=0x0099FF
            )
            embed.timestamp = datetime.now()
            
            await ctx.reply(embed=embed)
            logger.info(f'{ctx.author} kazał botowi opuścić kanał głosowy')
            
        except Exception as e:
            logger.error(f'Błąd podczas opuszczania kanału głosowego: {e}')
            await ctx.reply('❌ Wystąpił błąd podczas opuszczania kanału.')

    @commands.command(aliases=['glos'])
    async def voice(self, ctx):
        """Status kanału głosowego"""
        if not ctx.guild.voice_client:
            return await ctx.reply('📢 Nie jestem obecnie na żadnym kanale głosowym. Użyj `.join` żeby mnie zaprosić!')
        
        channel = ctx.guild.voice_client.channel
        
        embed = discord.Embed(
            title='🎙️ Status Kanału Głosowego',
            color=0x0099FF
        )
        embed.add_field(name='Kanał', value=channel.name, inline=True)
        embed.add_field(name='Status połączenia', value='Połączony', inline=True)
        embed.add_field(name='Użytkowników na kanale', value=len(channel.members), inline=True)
        embed.timestamp = datetime.now()
        
        await ctx.reply(embed=embed)

# --- KOMENDY UPTIMEROBOT ---
class UptimeCog(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @commands.command()
    async def uptime(self, ctx, url=None):
        """Sprawdź status strony przez UptimeRobot"""
        if not url:
            return await ctx.reply('❌ Podaj URL strony do sprawdzenia. Przykład: `.uptime https://google.com`')
        
        async with ctx.channel.typing():
            try:
                # Pobierz monitory z UptimeRobot
                async with aiohttp.ClientSession() as session:
                    async with session.post(
                        'https://api.uptimerobot.com/v2/getMonitors',
                        data={
                            'api_key': 'm801180659-7f635eedeec2cc49829088eb',
                            'format': 'json',
                            'logs': 1,
                            'all_time_uptime_ratio': 1,
                            'custom_uptime_ratios': '1-7-30'
                        }
                    ) as response:
                        data = await response.json()
                        
                        if data.get('stat') != 'ok':
                            return await ctx.reply('❌ Błąd podczas pobierania danych z UptimeRobot.')
                        
                        monitors = data['monitors']
                        
                        # Znajdź monitor pasujący do URL
                        clean_url = url.replace('https://', '').replace('http://', '').replace('www.', '')
                        monitor = None
                        
                        for m in monitors:
                            if clean_url in m['url'] or m['url'] in clean_url:
                                monitor = m
                                break
                        
                        if monitor:
                            status_color = 0x00FF00 if monitor['status'] == 2 else 0xFF0000
                            status_text = '🟢 Online' if monitor['status'] == 2 else '🔴 Offline'
                            
                            monitor_types = {1: 'HTTP(s)', 2: 'Słowo kluczowe', 3: 'Ping', 4: 'Port'}
                            type_text = monitor_types.get(monitor['type'], 'Nieznany')
                            
                            embed = discord.Embed(
                                title='📊 Status Monitora',
                                color=status_color
                            )
                            embed.add_field(name='Nazwa', value=monitor['friendly_name'], inline=True)
                            embed.add_field(name='URL', value=monitor['url'], inline=True)
                            embed.add_field(name='Status', value=status_text, inline=True)
                            embed.add_field(name='Uptime (30 dni)', value=f"{monitor['all_time_uptime_ratio']}%", inline=True)
                            embed.add_field(name='Typ', value=type_text, inline=True)
                            embed.timestamp = datetime.now()
                            
                            await ctx.reply(embed=embed)
                        else:
                            await ctx.reply(f'❌ Nie znaleziono monitora dla URL: {url}')
                            
            except Exception as e:
                logger.error(f'Błąd UptimeRobot: {e}')
                await ctx.reply('❌ Błąd podczas pobierania danych z UptimeRobot.')