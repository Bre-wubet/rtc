/**
 * Time Formatting Utilities
 * Format dates and times for display
 */

/**
 * Format time as HH:MM:SS
 */
export const formatTime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format date as relative time (e.g., "2 minutes ago")
 */
export const formatRelativeTime = (date) => {
  const now = new Date();
  const diff = Math.floor((now - new Date(date)) / 1000);

  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;

  return new Date(date).toLocaleDateString();
};

/**
 * Format date as DD/MM/YYYY
 */
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString();
};

/**
 * Format timestamp as HH:MM
 */
export const formatTimeStamp = (date) => {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default {
  formatTime,
  formatRelativeTime,
  formatDate,
  formatTimeStamp,
};

