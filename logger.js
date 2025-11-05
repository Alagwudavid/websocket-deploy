const fs = require('fs');
const path = require('path');

class NotificationLogger {
    constructor() {
        this.logDir = path.join(__dirname, 'logs');
        this.logFile = path.join(this.logDir, 'notificationSocket.log');

        // Ensure logs directory exists
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    log(level, message, data = null) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level: level.toUpperCase(),
            message,
            data
        };

        const logLine = JSON.stringify(logEntry) + '\n';

        // Append to log file
        fs.appendFileSync(this.logFile, logLine);

        // Also output to console for development
        // if (process.env.NODE_ENV !== 'production') {
        //     const emoji = this.getLogEmoji(level);
        //     console.log(`${emoji} [${timestamp}] ${level.toUpperCase()}: ${message}`, data ? data : '');
        // }
    }

    getLogEmoji(level) {
        switch (level.toLowerCase()) {
            case 'info': return 'ℹ️';
            case 'warn': return '⚠️';
            case 'error': return '❌';
            case 'success': return '✅';
            case 'debug': return '🐛';
            case 'websocket': return '🔌';
            case 'notification': return '🔔';
            case 'auth': return '🔐';
            default: return '📝';
        }
    }

    info(message, data) {
        this.log('info', message, data);
    }

    warn(message, data) {
        this.log('warn', message, data);
    }

    error(message, data) {
        this.log('error', message, data);
    }

    success(message, data) {
        this.log('success', message, data);
    }

    debug(message, data) {
        this.log('debug', message, data);
    }

    websocket(message, data) {
        this.log('websocket', message, data);
    }

    notification(message, data) {
        this.log('notification', message, data);
    }

    auth(message, data) {
        this.log('auth', message, data);
    }

    // Clean old logs (keep last 7 days)
    cleanOldLogs() {
        try {
            const stats = fs.statSync(this.logFile);
            const fileAge = Date.now() - stats.mtime.getTime();
            const daysOld = fileAge / (1000 * 60 * 60 * 24);

            if (daysOld > 7) {
                fs.unlinkSync(this.logFile);
                this.info('Old log file cleaned');
            }
        } catch (error) {
            // Log file doesn't exist yet, which is fine
        }
    }
}

module.exports = new NotificationLogger();
