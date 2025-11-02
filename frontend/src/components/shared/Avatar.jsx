/**
 * Avatar Component
 * User avatar with fallback to initials
 * Supports presence indicators for different statuses
 */
import { clsx } from 'clsx';

const Avatar = ({ src, name, size = 'md', status, className, ...props }) => {
  const sizes = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-24 h-24 text-2xl',
  };

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div className={clsx('relative inline-block', className)} {...props}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={clsx('rounded-full object-cover', sizes[size])}
        />
      ) : (
        <div
          className={clsx(
            'rounded-full bg-blue-600 flex items-center justify-center text-white font-medium',
            sizes[size]
          )}
        >
          {getInitials(name)}
        </div>
      )}
      
      {status && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 rounded-full border-2 border-white',
            {
              'bg-green-500': status === 'ONLINE',
              'bg-yellow-500': status === 'IDLE' || status === 'AWAY',
              'bg-red-500': status === 'BUSY' || status === 'DO_NOT_DISTURB',
              'bg-purple-500': status === 'IN_CALL',
              'bg-gray-400': status === 'OFFLINE' || status === 'INVISIBLE'
            },
            size === 'xs' ? 'w-2 h-2' : 'w-3 h-3'
          )}
          title={status.replace('_', ' ').toLowerCase()}
        />
      )}
    </div>
  );
};

export default Avatar;

