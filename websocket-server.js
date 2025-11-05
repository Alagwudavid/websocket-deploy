const WebSocket = require('ws');
const url = require('url');
const logger = require('./logger');
const NotificationAPIClient = require('./notification-api-client');
const fetch = require('node-fetch');

// Initialize API client
const apiClient = new NotificationAPIClient();

// Create WebSocket server
const wss = new WebSocket.Server({ port: 8081 }, () => {
    logger.success('🚀 WebSocket server running on port 8081');
    console.log('🚀 WebSocket notification server ready on ws://localhost:8081');
});

// Store client connections by user ID
const clients = new Map();

// Store user last check times for polling
const userLastCheckTimes = new Map();

wss.on('connection', (ws, request) => {
    const query = url.parse(request.url, true).query;
    const token = query.token;
    const userId = query.user_id;

    logger.websocket('New connection attempt', { user_id: userId });

    // Validate token and authenticate user
    if (!token || !userId) {
        logger.auth('Invalid connection - missing token or user_id');
        ws.close(1008, 'Authentication required');
        return;
    }

    // Authenticate with the API
    authenticateAndConnect(ws, token, userId);
});

async function authenticateAndConnect(ws, token, userId) {
    try {
        let realToken = token;
        let user = null;

        // Check if this is an alias token
        if (token.startsWith('alias_')) {
            logger.auth('🔄 Validating alias token', { user_id: userId });

            // Validate alias token with Next.js API
            try {
                const response = await fetch(`http://localhost:3000/api/auth/alias-token?alias_token=${encodeURIComponent(token)}`);

                if (!response.ok) {
                    logger.auth('❌ Alias token validation failed', { user_id: userId, status: response.status });
                    ws.close(1008, 'Invalid alias token');
                    return;
                }

                const aliasData = await response.json();
                realToken = aliasData.realToken;

                logger.auth('✅ Alias token validated successfully', { user_id: userId });
            } catch (error) {
                logger.error('❌ Error validating alias token', { user_id: userId, error: error.message });
                ws.close(1008, 'Alias token validation error');
                return;
            }
        } else {
            logger.auth('🔄 Using direct token', { user_id: userId });
        }

        // Validate the real token with the API
        user = await apiClient.validateToken(realToken);

        if (!user) {
            logger.auth('Authentication failed for user', { user_id: userId });
            ws.close(1008, 'Authentication failed');
            return;
        }

        // Store user data and real token
        ws.userId = userId;
        ws.user = user;
        apiClient.setTokenForUser(userId, realToken);
        clients.set(userId, ws);
        userLastCheckTimes.set(userId, new Date().toISOString());

        logger.auth('User authenticated and connected', {
            user_id: userId,
            user_name: user.name,
            token_type: token.startsWith('alias_') ? 'alias' : 'direct'
        });

        // Send initial notification data
        await sendInitialNotifications(ws, userId);

        // Handle incoming messages
        ws.on('message', async (message) => {
            try {
                const data = JSON.parse(message.toString());
                logger.websocket('Received message', {
                    user_id: userId,
                    type: data.type
                });

                switch (data.type) {
                    case 'mark_read':
                        await handleMarkAsRead(ws, userId, data.notificationId);
                        break;

                    case 'mark_all_read':
                        await handleMarkAllAsRead(ws, userId);
                        break;

                    default:
                        logger.warn('Unknown message type', {
                            user_id: userId,
                            type: data.type
                        });
                }
            } catch (error) {
                logger.error('Error parsing message', {
                    user_id: userId,
                    error: error.message
                });
                ws.send(JSON.stringify({
                    type: 'error',
                    message: 'Invalid message format'
                }));
            }
        });

        // Handle disconnection
        ws.on('close', (code, reason) => {
            logger.websocket('User disconnected', {
                user_id: userId,
                code,
                reason: reason.toString()
            });
            clients.delete(userId);
            userLastCheckTimes.delete(userId);
        });

        ws.on('error', (error) => {
            logger.error('WebSocket error', {
                user_id: userId,
                error: error.message
            });
            clients.delete(userId);
            userLastCheckTimes.delete(userId);
        });

    } catch (error) {
        logger.error('Authentication error', {
            user_id: userId,
            error: error.message
        });
        ws.close(1011, 'Internal server error');
    }
}

async function sendInitialNotifications(ws, userId) {
    try {
        // Only send unread notifications initially to prevent old notifications showing as new
        const unreadData = await apiClient.getUnreadNotifications(userId, 10);
        const unreadCount = await apiClient.getUnreadNotificationsCount(userId);

        ws.send(JSON.stringify({
            type: 'initial_data',
            notifications: unreadData,
            unread_count: unreadCount
        }));

        logger.notification('Initial unread notifications sent', {
            user_id: userId,
            count: unreadData.length,
            unread: unreadCount
        });
    } catch (error) {
        logger.error('Failed to send initial notifications', {
            user_id: userId,
            error: error.message
        });
    }
}

async function handleMarkAsRead(ws, userId, notificationId) {
    try {
        const success = await apiClient.markNotificationAsRead(userId, notificationId);

        if (success) {
            ws.send(JSON.stringify({
                type: 'notification_read',
                notificationId: notificationId,
                read_at: new Date().toISOString()
            }));

            logger.notification('Notification marked as read via WebSocket', {
                user_id: userId,
                notification_id: notificationId
            });
        } else {
            ws.send(JSON.stringify({
                type: 'error',
                message: 'Failed to mark notification as read'
            }));
        }
    } catch (error) {
        logger.error('Error handling mark as read', {
            user_id: userId,
            notification_id: notificationId,
            error: error.message
        });
    }
}

async function handleMarkAllAsRead(ws, userId) {
    try {
        const success = await apiClient.markAllNotificationsAsRead(userId);

        if (success) {
            ws.send(JSON.stringify({
                type: 'notifications_bulk_read',
                read_at: new Date().toISOString()
            }));

            logger.notification('All notifications marked as read via WebSocket', {
                user_id: userId
            });
        } else {
            ws.send(JSON.stringify({
                type: 'error',
                message: 'Failed to mark all notifications as read'
            }));
        }
    } catch (error) {
        logger.error('Error handling mark all as read', {
            user_id: userId,
            error: error.message
        });
    }
}

// Poll for new notifications and broadcast to connected clients
async function pollForNewNotifications() {
    if (clients.size === 0) {
        return; // No connected clients
    }

    logger.debug('Polling for new notifications', { connected_clients: clients.size });

    for (const [userId, ws] of clients) {
        if (ws.readyState !== WebSocket.OPEN) {
            clients.delete(userId);
            userLastCheckTimes.delete(userId);
            continue;
        }

        try {
            const lastCheckTime = userLastCheckTimes.get(userId);
            const newNotifications = await apiClient.checkForNewNotifications(userId, lastCheckTime);

            if (newNotifications.length > 0) {
                // Send each new notification
                for (const notification of newNotifications) {
                    ws.send(JSON.stringify({
                        type: 'new_notification',
                        notification: notification
                    }));
                }

                logger.notification('New notifications broadcasted', {
                    user_id: userId,
                    count: newNotifications.length
                });
            }

            // Update last check time
            userLastCheckTimes.set(userId, new Date().toISOString());

        } catch (error) {
            logger.error('Error polling notifications for user', {
                user_id: userId,
                error: error.message
            });
        }
    }
}

// Poll for new notifications every 10 seconds
setInterval(pollForNewNotifications, 10000);

// Clean old logs daily
setInterval(() => {
    logger.cleanOldLogs();
}, 24 * 60 * 60 * 1000);

// Graceful shutdown
process.on('SIGINT', () => {
    logger.info('Shutting down WebSocket server...');
    wss.close(() => {
        logger.success('WebSocket server closed');
        process.exit(0);
    });
});

logger.info('WebSocket notification server ready');
logger.info('Endpoints: ws://localhost:8081/notifications?token=YOUR_TOKEN&user_id=USER_ID');