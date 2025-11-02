/**
 * Notification Store (Zustand)
 * Manages app-wide notifications and alerts
 */
import { create } from 'zustand';

const useNotificationStore = create((set, get) => ({
  // State
  notifications: [], // Array of notification objects
  soundEnabled: true,
  vibrationEnabled: true,
  
  // Notification types
  NOTIFICATION_TYPES: {
    INCOMING_CALL: 'INCOMING_CALL',
    USER_JOINED: 'USER_JOINED',
    USER_LEFT: 'USER_LEFT',
    NEW_MESSAGE: 'NEW_MESSAGE',
    SCREEN_SHARE_STARTED: 'SCREEN_SHARE_STARTED',
    SCREEN_SHARE_STOPPED: 'SCREEN_SHARE_STOPPED',
    ROOM_INVITATION: 'ROOM_INVITATION',
    CONNECTION_ISSUE: 'CONNECTION_ISSUE',
    INFO: 'INFO',
    SUCCESS: 'SUCCESS',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
  },

  // Actions
  /**
   * Add notification
   */
  addNotification: (notification) => {
    const id = `notif-${Date.now()}-${Math.random()}`;
    const newNotification = {
      id,
      timestamp: new Date(),
      duration: 5000, // default 5 seconds
      ...notification,
    };

    set((state) => ({
      notifications: [...state.notifications, newNotification],
    }));

    // Auto-remove after duration
    if (newNotification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(id);
      }, newNotification.duration);
    }

    // Play sound if enabled
    if (get().soundEnabled && notification.sound) {
      get().playSound(notification.sound);
    }

    // Vibrate if enabled
    if (get().vibrationEnabled && notification.vibrate) {
      get().vibrate();
    }

    return id;
  },

  /**
   * Remove notification
   */
  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  /**
   * Clear all notifications
   */
  clearAll: () => {
    set({ notifications: [] });
  },

  /**
   * Show incoming call notification
   */
  notifyIncomingCall: (caller, callType) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.INCOMING_CALL,
      title: 'Incoming Call',
      message: `${caller.username || caller.name} is calling...`,
      sound: 'ringtone',
      vibrate: true,
      duration: 30000, // 30 seconds
      data: { caller, callType },
    });
  },

  /**
   * Show user joined notification
   */
  notifyUserJoined: (user, roomName) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.USER_JOINED,
      title: 'User Joined',
      message: `${user.username || user.name} joined ${roomName || 'the room'}`,
      sound: 'join',
      duration: 3000,
      data: { user, roomName },
    });
  },

  /**
   * Show user left notification
   */
  notifyUserLeft: (user, roomName) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.USER_LEFT,
      title: 'User Left',
      message: `${user.username || user.name} left ${roomName || 'the room'}`,
      sound: 'leave',
      duration: 3000,
      data: { user, roomName },
    });
  },

  /**
   * Show new message notification
   */
  notifyNewMessage: (sender, message, roomName) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.NEW_MESSAGE,
      title: sender.username || sender.name,
      message: message.content || 'New message',
      sound: 'message',
      duration: 4000,
      data: { sender, message, roomName },
    });
  },

  /**
   * Show screen share started notification
   */
  notifyScreenShareStarted: (user) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.SCREEN_SHARE_STARTED,
      title: 'Screen Sharing',
      message: `${user.username || user.name} started sharing their screen`,
      sound: 'notification',
      duration: 3000,
      data: { user },
    });
  },

  /**
   * Show screen share stopped notification
   */
  notifyScreenShareStopped: (user) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.SCREEN_SHARE_STOPPED,
      title: 'Screen Sharing',
      message: `${user.username || user.name} stopped sharing their screen`,
      duration: 3000,
      data: { user },
    });
  },

  /**
   * Show room invitation notification
   */
  notifyRoomInvitation: (room, invitedBy) => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    const roomName = room?.name || 'a room';
    return addNotification({
      type: NOTIFICATION_TYPES.ROOM_INVITATION,
      title: 'Room Invitation',
      message: `${invitedBy?.username || invitedBy?.name || 'Someone'} invited you to join ${roomName}`,
      sound: 'notification',
      duration: 10000, // 10 seconds - longer duration for invitations
      data: { room, invitedBy },
    });
  },

  /**
   * Show success notification
   */
  success: (message, title = 'Success') => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.SUCCESS,
      title,
      message,
      sound: 'success',
      duration: 3000,
    });
  },

  /**
   * Show error notification
   */
  error: (message, title = 'Error') => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.ERROR,
      title,
      message,
      sound: 'error',
      duration: 5000,
    });
  },

  /**
   * Show warning notification
   */
  warning: (message, title = 'Warning') => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.WARNING,
      title,
      message,
      duration: 4000,
    });
  },

  /**
   * Show info notification
   */
  info: (message, title = 'Info') => {
    const { NOTIFICATION_TYPES, addNotification } = get();
    return addNotification({
      type: NOTIFICATION_TYPES.INFO,
      title,
      message,
      duration: 3000,
    });
  },

  /**
   * Play sound using Web Audio API (more reliable than file loading)
   */
  playSound: (soundType) => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Different frequencies and patterns for different sound types
      switch (soundType) {
        case 'ringtone':
          // Ringing tone: two-tone pattern
          oscillator.frequency.value = 800;
          oscillator.type = 'sine';
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.3);
          
          // Second tone after short pause
          setTimeout(() => {
            const osc2 = audioContext.createOscillator();
            const gain2 = audioContext.createGain();
            osc2.connect(gain2);
            gain2.connect(audioContext.destination);
            osc2.frequency.value = 1000;
            osc2.type = 'sine';
            gain2.gain.setValueAtTime(0.3, audioContext.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            osc2.start(audioContext.currentTime);
            osc2.stop(audioContext.currentTime + 0.3);
          }, 400);
          return;
          
        case 'message':
          // Short beep for messages
          oscillator.frequency.value = 600;
          oscillator.type = 'sine';
          gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
          break;
          
        case 'join':
          // Upward tone for join
          oscillator.frequency.value = 400;
          oscillator.type = 'sine';
          oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.3);
          gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          break;
          
        case 'leave':
          // Downward tone for leave
          oscillator.frequency.value = 800;
          oscillator.type = 'sine';
          oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.3);
          gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          break;
          
        case 'success':
          // Pleasant two-tone for success
          oscillator.frequency.value = 523; // C5
          oscillator.type = 'sine';
          gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.15);
          
          setTimeout(() => {
            const osc2 = audioContext.createOscillator();
            const gain2 = audioContext.createGain();
            osc2.connect(gain2);
            gain2.connect(audioContext.destination);
            osc2.frequency.value = 659; // E5
            osc2.type = 'sine';
            gain2.gain.setValueAtTime(0.25, audioContext.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            osc2.start(audioContext.currentTime);
            osc2.stop(audioContext.currentTime + 0.2);
          }, 150);
          return;
          
        case 'error':
          // Harsh tone for errors
          oscillator.frequency.value = 200;
          oscillator.type = 'square';
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
          break;
          
        case 'notification':
        default:
          // Default notification beep
          oscillator.frequency.value = 800;
          oscillator.type = 'sine';
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
          break;
      }
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + (soundType === 'error' ? 0.4 : 0.5));
    } catch (error) {
      // Silently fail - sound is not critical
      console.debug('[NotificationStore] Could not play sound:', error);
    }
  },

  /**
   * Vibrate device
   */
  vibrate: () => {
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    } catch (error) {
      console.warn('Error vibrating:', error);
    }
  },

  /**
   * Toggle sound
   */
  toggleSound: () => {
    set((state) => ({ soundEnabled: !state.soundEnabled }));
  },

  /**
   * Toggle vibration
   */
  toggleVibration: () => {
    set((state) => ({ vibrationEnabled: !state.vibrationEnabled }));
  },

  /**
   * Set sound enabled
   */
  setSoundEnabled: (enabled) => {
    set({ soundEnabled: enabled });
  },

  /**
   * Set vibration enabled
   */
  setVibrationEnabled: (enabled) => {
    set({ vibrationEnabled: enabled });
  },
}));

export default useNotificationStore;

