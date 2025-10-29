/**
 * Call Store (Zustand)
 * Manages voice/video call lifecycle
 */
import { create } from 'zustand';
import useSocketStore from './useSocketStore.js';
import { SOCKET_EVENTS } from '../utils/constants.js';

const useCallStore = create((set, get) => ({
  // State
  currentCall: null, // { id, callType, roomId, initiatorId, receiverId, status }
  incomingCall: null, // { call, from }
  isRinging: false,
  error: null,

  // Actions
  startCall: ({ callType, roomId, receiverId }) => {
    const { emit } = useSocketStore.getState();
    emit(SOCKET_EVENTS.START_CALL, { callType, roomId, receiverId });
  },

  endCall: (status = 'COMPLETED') => {
    const { emit } = useSocketStore.getState();
    const callId = get().currentCall?.id;
    if (!callId) return;
    emit(SOCKET_EVENTS.END_CALL, { callId, status });
  },

  acceptCall: () => {
    const { emit } = useSocketStore.getState();
    const incomingCall = get().incomingCall;
    const callId = incomingCall?.call?.id;
    if (!callId) return;
    
    // Set current call immediately so UI can navigate
    const acceptedCall = {
      ...incomingCall.call,
      status: 'ONGOING',
    };
    set({ currentCall: acceptedCall, incomingCall: null, isRinging: false });
    
    // Emit acceptance to server
    emit(SOCKET_EVENTS.ACCEPT_CALL, { callId });
  },

  rejectCall: () => {
    const { emit } = useSocketStore.getState();
    const callId = get().incomingCall?.call?.id;
    if (!callId) return;
    
    // Clear incoming call immediately
    set({ incomingCall: null, isRinging: false });
    
    // Emit rejection to server
    emit(SOCKET_EVENTS.REJECT_CALL, { callId });
  },

  setIncomingCall: (payload) => set({ incomingCall: payload, isRinging: true }),
  clearIncomingCall: () => set({ incomingCall: null, isRinging: false }),
  setCurrentCall: (call) => set({ currentCall: call }),
  setError: (error) => set({ error }),
}));

export default useCallStore;


