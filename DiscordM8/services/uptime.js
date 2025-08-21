const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const UPTIMEROBOT_API_URL = 'https://api.uptimerobot.com/v2';

/**
 * Pobiera listę wszystkich monitorów z UptimeRobot
 * @returns {Promise<Array>} - Lista monitorów
 */
async function getMonitors() {
    try {
        const response = await axios.post(`${UPTIMEROBOT_API_URL}/getMonitors`, {
            api_key: config.uptimeRobotApiKey,
            format: 'json',
            logs: 1,
            all_time_uptime_ratio: 1,
            custom_uptime_ratios: '1-7-30'
        });

        if (response.data.stat !== 'ok') {
            throw new Error(`UptimeRobot API Error: ${response.data.error?.message || 'Nieznany błąd'}`);
        }

        logger.log(`Pobrano ${response.data.monitors.length} monitorów z UptimeRobot`);
        return response.data.monitors;

    } catch (error) {
        if (error.response) {
            logger.error(`UptimeRobot API Error: ${error.response.status} - ${error.response.statusText}`);
            throw new Error(`Błąd API UptimeRobot: ${error.response.status}`);
        } else if (error.request) {
            logger.error('Brak odpowiedzi z UptimeRobot API');
            throw new Error('Brak połączenia z UptimeRobot API');
        } else {
            logger.error('Błąd UptimeRobot:', error.message);
            throw error;
        }
    }
}

/**
 * Pobiera szczegóły konkretnego monitora
 * @param {string} monitorId - ID monitora
 * @returns {Promise<Object>} - Szczegóły monitora
 */
async function getMonitor(monitorId) {
    try {
        const response = await axios.post(`${UPTIMEROBOT_API_URL}/getMonitors`, {
            api_key: config.uptimeRobotApiKey,
            format: 'json',
            monitors: monitorId,
            logs: 1,
            all_time_uptime_ratio: 1,
            custom_uptime_ratios: '1-7-30',
            response_times: 1,
            response_times_limit: 10
        });

        if (response.data.stat !== 'ok') {
            throw new Error(`UptimeRobot API Error: ${response.data.error?.message || 'Nieznany błąd'}`);
        }

        if (response.data.monitors.length === 0) {
            throw new Error('Monitor nie został znaleziony');
        }

        return response.data.monitors[0];

    } catch (error) {
        logger.error('Błąd podczas pobierania monitora:', error);
        throw error;
    }
}

/**
 * Sprawdza status wszystkich monitorów
 * @returns {Promise<Object>} - Statystyki statusów
 */
async function getAccountStats() {
    try {
        const monitors = await getMonitors();
        
        const stats = {
            total: monitors.length,
            up: 0,
            down: 0,
            paused: 0,
            avgUptime: 0
        };

        let totalUptime = 0;
        
        monitors.forEach(monitor => {
            switch (monitor.status) {
                case 2: // Up
                    stats.up++;
                    break;
                case 9: // Down
                    stats.down++;
                    break;
                case 0: // Paused
                    stats.paused++;
                    break;
            }
            
            totalUptime += parseFloat(monitor.all_time_uptime_ratio || 0);
        });

        if (monitors.length > 0) {
            stats.avgUptime = (totalUptime / monitors.length).toFixed(2);
        }

        return stats;

    } catch (error) {
        logger.error('Błąd podczas pobierania statystyk:', error);
        throw error;
    }
}

/**
 * Konwertuje typ monitora na czytelny tekst po polsku
 * @param {number} type - Typ monitora
 * @returns {string} - Nazwa typu po polsku
 */
function getMonitorType(type) {
    const types = {
        1: 'HTTP(s)',
        2: 'Słowo kluczowe',
        3: 'Ping',
        4: 'Port'
    };
    
    return types[type] || 'Nieznany';
}

/**
 * Konwertuje status monitora na czytelny tekst po polsku
 * @param {number} status - Status monitora
 * @returns {string} - Status po polsku z emoji
 */
function getMonitorStatus(status) {
    const statuses = {
        0: '⏸️ Wstrzymany',
        1: '⚠️ Nie monitorowany jeszcze',
        2: '🟢 Online',
        8: '⚠️ Wydaje się być offline',
        9: '🔴 Offline'
    };
    
    return statuses[status] || '❓ Nieznany status';
}

/**
 * Formatuje czas ostatniej kontroli
 * @param {number} timestamp - Timestamp Unix
 * @returns {string} - Sformatowana data po polsku
 */
function formatLastCheck(timestamp) {
    if (!timestamp) return 'Nigdy';
    
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('pl-PL', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

module.exports = {
    getMonitors,
    getMonitor,
    getAccountStats,
    getMonitorType,
    getMonitorStatus,
    formatLastCheck
};
