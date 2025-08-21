# Overview

This is a comprehensive Polish Discord bot built with Python that provides moderation capabilities, AI-powered conversations, voice channel functionality, fun commands, and automatic messaging features. The bot responds to commands with a dot prefix (.) and can engage in natural Polish conversations when mentioned or messaged directly. It integrates with Google's Gemini AI model for intelligent responses and UptimeRobot API for monitoring services.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Framework
- **Discord.py**: Main Discord API wrapper handling bot interactions, events, and message processing
- **Python 3.11**: Runtime environment with asyncio and async/await patterns
- **Event-driven architecture**: Message events trigger command parsing or AI conversation flows
- **Cog system**: Commands organized in separate cogs (modules) for better structure

## Command System
- **Prefix-based commands**: Uses dot (.) prefix for administrative functions
- **Modular command structure**: Commands organized in separate files by category (moderation, etc.)
- **Permission-based access control**: Checks Discord permissions before executing moderation commands

## AI Integration
- **Google Gemini 2.5-flash**: Latest model for natural language processing and conversation generation
- **Context management**: Maintains conversation history using Python dictionaries for personalized interactions
- **Polish language optimization**: System prompts specifically designed for Polish conversations with appropriate vulgarity
- **Response length limiting**: Ensures Discord's 2000 character message limit compliance
- **Occasional Wólka references**: Bot occasionally mentions "Wólka Kosowska" as family in responses

## External Service Integration
- **UptimeRobot API**: Service monitoring and uptime statistics retrieval
- **RESTful API calls**: aiohttp for HTTP requests to external services
- **Error handling**: Comprehensive error catching and user-friendly error messages

## Voice Channel Integration
- **Join/Leave Commands**: Bot can join and leave voice channels on request
- **Auto-leave functionality**: Automatically leaves empty voice channels after 1 minute
- **Voice status monitoring**: Commands to check current voice channel status

## Configuration Management
- **Environment variables**: Secure storage of API keys and tokens via python-dotenv
- **Centralized config**: Single configuration file with bot settings, colors, and moderation parameters
- **Default fallbacks**: Backup values for optional configurations

## Fun Commands System
- **Random facts**: Interesting facts in Polish
- **Motivational quotes**: Inspirational quotes in Polish
- **Programming jokes**: Developer humor in Polish
- **Coin flip and dice**: Random number generation games
- **Magic 8-ball**: Fortune telling responses in Polish
- **User and server info**: Detailed information commands

## Automatic Messaging System
- **Welcome messages**: Greets new users with Polish messages
- **Farewell messages**: Says goodbye to leaving users
- **Random chat messages**: Periodically sends random messages (every 2 hours, 30% chance)
- **Random user pings**: Occasionally mentions random users (every 3 hours, 20% chance)
- **Wólka references**: Randomly includes "Wólka Kosowska" references in messages

## Logging System
- **Python logging**: Standard Python logging with timestamps
- **Multiple log levels**: Error, warning, info, and debug categorization
- **Console output**: Direct console logging for development and monitoring
- **Polish-language log messages**: All logs in Polish for consistency

## Security Features
- **Permission validation**: Checks user permissions before executing privileged commands
- **Input sanitization**: Validates user mentions and command arguments
- **Rate limiting**: Built-in Discord.js rate limiting for API calls
- **Bot message filtering**: Ignores messages from other bots to prevent loops

# External Dependencies

## Required APIs
- **Discord Bot Token**: Authentication for Discord API access
- **Gemini API Key**: Access to Google Gemini AI model for conversations
- **UptimeRobot API Key**: Service monitoring and uptime data retrieval

## Core Libraries
- **discord.py**: Discord API wrapper and bot framework
- **google-genai**: Google Gemini AI API client
- **aiohttp**: Async HTTP client for external API requests
- **python-dotenv**: Environment variable management
- **PyNaCl**: Voice support for Discord.py
- **asyncio**: Asynchronous programming support

## Infrastructure Requirements
- **Python 3.11 environment**: Runtime for Python execution
- **Internet connectivity**: Required for Discord, Gemini AI, and UptimeRobot API access
- **Persistent process**: Bot requires continuous running for Discord event handling
- **Voice support**: PyNaCl library for voice channel functionality