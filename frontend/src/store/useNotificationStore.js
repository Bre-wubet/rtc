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
   * Play sound
   */
  playSound: (soundType) => {
    try {
      // Create audio element and play
      const audio = new Audio();
      
      switch (soundType) {
        case 'ringtone':
          // You can replace with actual audio file paths
          audio.src = '/sounds/ringtone.mp3';
          audio.loop = true;
          break;
        case 'message':
          audio.src = '/sounds/message.mp3';
          break;
        case 'join':
          audio.src = '/sounds/join.mp3';
          break;
        case 'leave':
          audio.src = '/sounds/leave.mp3';
          break;
        case 'notification':
          audio.src = '/sounds/notification.mp3';
          break;
        case 'success':
          audio.src = '/sounds/success.mp3';
          break;
        case 'error':
          audio.src = '/sounds/error.mp3';
          break;
        default:
          // Default notification beep using Web Audio API
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.value = 800;
          oscillator.type = 'sine';
          
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.5);
          return;
      }
      
      audio.volume = 0.5;
      audio.play().catch((e) => console.warn('Could not play sound:', e));
    } catch (error) {
      console.warn('Error playing sound:', error);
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

