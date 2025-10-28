/**
 * ToastNotification Component
 * Displays toast notifications
 */
import { useEffect } from 'react';
import useNotificationStore from '../../store/useNotificationStore';

const ToastNotification = () => {
  const { notifications, removeNotification } = useNotificationStore();

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onClose={() => removeNotification(notification.id)}
        />
      ))}
    </div>
  );
};

const NotificationItem = ({ notification, onClose }) => {
  const { type, title, message, duration } = notification;

  // Get icon and color based on type
  const getTypeStyles = () => {
    const NOTIFICATION_TYPES = useNotificationStore.getState().NOTIFICATION_TYPES;
    
    switch (type) {
      case NOTIFICATION_TYPES.SUCCESS:
        return {
          bg: 'bg-green-50 border-green-200',
          icon: 'text-green-500',
          iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
        };
      case NOTIFICATION_TYPES.ERROR:
        return {
          bg: 'bg-red-50 border-red-200',
          icon: 'text-red-500',
          iconPath: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
        };
      case NOTIFICATION_TYPES.WARNING:
        return {
          bg: 'bg-yellow-50 border-yellow-200',
          icon: 'text-yellow-500',
          iconPath: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
        };
      case NOTIFICATION_TYPES.INCOMING_CALL:
        return {
          bg: 'bg-blue-50 border-blue-200',
          icon: 'text-blue-500',
          iconPath: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z',
        };
      case NOTIFICATION_TYPES.NEW_MESSAGE:
        return {
          bg: 'bg-purple-50 border-purple-200',
          icon: 'text-purple-500',
          iconPath: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
        };
      case NOTIFICATION_TYPES.USER_JOINED:
      case NOTIFICATION_TYPES.USER_LEFT:
        return {
          bg: 'bg-indigo-50 border-indigo-200',
          icon: 'text-indigo-500',
          iconPath: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
        };
      case NOTIFICATION_TYPES.SCREEN_SHARE_STARTED:
      case NOTIFICATION_TYPES.SCREEN_SHARE_STOPPED:
        return {
          bg: 'bg-cyan-50 border-cyan-200',
          icon: 'text-cyan-500',
          iconPath: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
        };
      default:
        return {
          bg: 'bg-gray-50 border-gray-200',
          icon: 'text-gray-500',
          iconPath: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        };
    }
  };

  const styles = getTypeStyles();

  return (
    <div
      className={`${styles.bg} border rounded-lg shadow-lg p-4 flex items-start gap-3 animate-slide-in-right`}
      role="alert"
    >
      {/* Icon */}
      <svg
        className={`w-6 h-6 ${styles.icon} flex-shrink-0`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d={styles.iconPath}
        />
      </svg>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold text-gray-900">{title}</p>}
        {message && <p className="text-sm text-gray-700 mt-1">{message}</p>}
      </div>

      {/* Close button */}
      <button
        onClick={onClose}
        className="flex-shrink-0 text-gray-400 hover:text-gray-600 focus:outline-none"
        aria-label="Close notification"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
};

export default ToastNotification;

