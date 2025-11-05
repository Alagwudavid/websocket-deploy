const https = require('https');
const http = require('http');
const logger = require('./logger');

class NotificationAPIClient {
    constructor(baseUrl = 'http://127.0.0.1:8000/api') {
        this.baseUrl = baseUrl;
        this.lastFetchTime = new Date().toISOString();
    }

    async makeRequest(endpoint, options = {}) {
        return new Promise((resolve, reject) => {
            const url = `${this.baseUrl}${endpoint}`;
            const urlObj = new URL(url);

            const requestOptions = {
                hostname: urlObj.hostname,
                port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
                path: urlObj.pathname + urlObj.search,
                method: options.method || 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...options.headers
                }
            };

            const httpModule = urlObj.protocol === 'https:' ? https : http;

            const req = httpModule.request(requestOptions, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    try {
                        const jsonData = JSON.parse(data);
                        resolve({ statusCode: res.statusCode, data: jsonData });
                    } catch (error) {
                        logger.error('Failed to parse API response', { endpoint, error: error.message });
                        reject(error);
                    }
                });
            });

            req.on('error', (error) => {
                logger.error('API request failed', { endpoint, error: error.message });
                reject(error);
            });

            if (options.body) {
                req.write(JSON.stringify(options.body));
            }

            req.end();
        });
    }

    async validateToken(token) {
        try {
            const response = await this.makeRequest('/auth/profile', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                logger.auth('Token validation successful', { user_id: response.data.data.id });
                return response.data.data;
            } else {
                logger.auth('Token validation failed', { statusCode: response.statusCode });
                return null;
            }
        } catch (error) {
            logger.auth('Token validation error', { error: error.message });
            return null;
        }
    }

    async getNotifications(userId, limit = 10, offset = 0) {
        try {
            const response = await this.makeRequest(`/notifications?limit=${limit}&offset=${offset}`, {
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                logger.notification('Notifications fetched successfully', {
                    user_id: userId,
                    count: response.data.data.notifications.length
                });
                return response.data.data;
            } else {
                logger.error('Failed to fetch notifications', {
                    user_id: userId,
                    statusCode: response.statusCode
                });
                return { notifications: [], unread_count: 0 };
            }
        } catch (error) {
            logger.error('Error fetching notifications', { user_id: userId, error: error.message });
            return { notifications: [], unread_count: 0 };
        }
    }

    async getUnreadNotifications(userId, limit = 10) {
        try {
            const response = await this.makeRequest(`/notifications/unread?limit=${limit}`, {
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                logger.notification('Unread notifications fetched successfully', {
                    user_id: userId,
                    count: response.data.data.length
                });
                return response.data.data;
            } else {
                logger.error('Failed to fetch unread notifications', {
                    user_id: userId,
                    statusCode: response.statusCode
                });
                return [];
            }
        } catch (error) {
            logger.error('Error fetching unread notifications', { user_id: userId, error: error.message });
            return [];
        }
    }

    async getUnreadNotificationsCount(userId) {
        try {
            const response = await this.makeRequest('/notifications/unread/count', {
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                return response.data.data.count;
            } else {
                return 0;
            }
        } catch (error) {
            logger.error('Error fetching unread count', { user_id: userId, error: error.message });
            return 0;
        }
    }

    async markNotificationAsRead(userId, notificationId) {
        try {
            const response = await this.makeRequest(`/notifications/${notificationId}/read`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                logger.notification('Notification marked as read', {
                    user_id: userId,
                    notification_id: notificationId
                });
                return true;
            } else {
                logger.error('Failed to mark notification as read', {
                    user_id: userId,
                    notification_id: notificationId,
                    statusCode: response.statusCode
                });
                return false;
            }
        } catch (error) {
            logger.error('Error marking notification as read', {
                user_id: userId,
                notification_id: notificationId,
                error: error.message
            });
            return false;
        }
    }

    async markAllNotificationsAsRead(userId) {
        try {
            const response = await this.makeRequest('/notifications/read-all', {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                logger.notification('All notifications marked as read', { user_id: userId });
                return true;
            } else {
                logger.error('Failed to mark all notifications as read', {
                    user_id: userId,
                    statusCode: response.statusCode
                });
                return false;
            }
        } catch (error) {
            logger.error('Error marking all notifications as read', {
                user_id: userId,
                error: error.message
            });
            return false;
        }
    }

    // Store tokens for users (in production, this should be more secure)
    setTokenForUser(userId, token) {
        if (!this.userTokens) {
            this.userTokens = new Map();
        }
        this.userTokens.set(userId, token);
    }

    getTokenForUser(userId) {
        if (!this.userTokens) {
            return null;
        }
        return this.userTokens.get(userId);
    }

    // Poll for new notifications and return any new ones
    async checkForNewNotifications(userId, lastCheckTime) {
        try {
            // Use the timestamp-based method for more accurate new notification detection
            const newNotifications = await this.getNotificationsSince(userId, lastCheckTime);

            if (newNotifications.length > 0) {
                logger.notification('New notifications found', {
                    user_id: userId,
                    new_count: newNotifications.length
                });
            }

            return newNotifications;
        } catch (error) {
            logger.error('Error checking for new notifications', {
                user_id: userId,
                error: error.message
            });
            return [];
        }
    }

    async getNotificationsSince(userId, timestamp) {
        try {
            const response = await this.makeRequest(`/notifications/since?timestamp=${encodeURIComponent(timestamp)}`, {
                headers: {
                    'Authorization': `Bearer ${this.getTokenForUser(userId)}`
                }
            });

            if (response.statusCode === 200 && response.data.success) {
                return response.data.data;
            } else {
                logger.error('Failed to fetch notifications since timestamp', {
                    user_id: userId,
                    timestamp,
                    statusCode: response.statusCode
                });
                return [];
            }
        } catch (error) {
            logger.error('Error fetching notifications since timestamp', {
                user_id: userId,
                timestamp,
                error: error.message
            });
            return [];
        }
    }
}

module.exports = NotificationAPIClient;
