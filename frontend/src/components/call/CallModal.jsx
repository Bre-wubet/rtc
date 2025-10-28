/**
 * CallModal Component
 * Incoming call modal
 */
import Modal from '../shared/Modal.jsx';
import Button from '../shared/Button.jsx';
import Avatar from '../shared/Avatar.jsx';
import useCallStore from '../../store/useCallStore.js';

const CallModal = ({ isOpen, caller, callType, onAccept, onReject }) => {
  const { incomingCall, acceptCall, rejectCall } = useCallStore();
  const open = isOpen ?? Boolean(incomingCall);
  const call = incomingCall?.call;
  const from = caller || incomingCall?.from;

  return (
    <Modal
      isOpen={open}
      onClose={onReject || rejectCall}
      size="sm"
      className="z-50"
    >
      <div className="text-center p-6">
        <Avatar
          src={from?.avatarUrl}
          name={from?.name || from?.username}
          size="xl"
          className="mx-auto mb-4"
          status={from?.status || 'IN_CALL'}
        />
        <h3 className="text-xl font-semibold mb-2">
          {from?.name || from?.username}
        </h3>
        <p className="text-gray-600 mb-6">
          {(callType || call?.callType) === 'VIDEO' ? 'Video' : 'Voice'} Call
        </p>
        
        <div className="flex space-x-4 justify-center">
          <Button
            variant="danger"
            onClick={onReject || rejectCall}
            className="w-16 h-16 rounded-full"
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
            </svg>
          </Button>
          
          <Button
            onClick={onAccept || acceptCall}
            className="w-16 h-16 rounded-full bg-green-600 hover:bg-green-700"
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
            </svg>
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default CallModal;

