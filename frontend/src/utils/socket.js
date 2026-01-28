import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
  }

  connect(token) {
    if (this.socket && this.connected) {
      return this.socket;
    }

    this.socket = io('http://localhost:3000', {
      auth: {
        token,
      },
    });

    this.socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      this.connected = true;
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.connected = false;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  joinNotifications() {
    if (this.socket && this.connected) {
      this.socket.emit('join_notifications');
    }
  }

  onNewNotification(callback) {
    if (this.socket) {
      this.socket.on('new_notification', callback);
    }
  }

  onUnreadCount(callback) {
    if (this.socket) {
      this.socket.on('unread_count', callback);
    }
  }

  onTaskUpdate(callback) {
    if (this.socket) {
      this.socket.on('task_update', callback);
    }
  }

  markAllNotificationsRead() {
    if (this.socket && this.connected) {
      this.socket.emit('mark_notifications_read');
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

export default new SocketService();
