/**
 * ChatRoomPage
 * Dedicated page for chat-only rooms (no video/audio)
 */
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore.js';
import { useChat } from '../hooks/useChat.js';
import useSocketStore from '../store/useSocketStore.js';
import { SOCKET_EVENTS } from '../utils/constants.js';
import ChatPanel from '../components/chat/ChatPanel.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import roomApi from '../api/roomApi.js';
import {
  InviteParticipantsModal,
  RoomDetailsPanel,
  ParticipantsList,
} from '../components/room/index.js';

const ChatRoomPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { emit, on, off } = useSocketStore();
  const { messages, sendMessage } = useChat(roomId);

  // Local state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [room, setRoom] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Refs for managing state
  const participantsRef = useRef([]);
  const hasJoinedRef = useRef(false);
  const isJoiningRef = useRef(false);
  const currentRoomIdRef = useRef(null);
  const listenersSetupRef = useRef(false);

  // Safe participant setter
  const setParticipantsSafe = useCallback((updater) => {
    setParticipants((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      participantsRef.current = next;
      return next;
    });
  }, []);

  // Room joining and participant management
  useEffect(() => {
    if (!roomId) return;

    // If already joined this room and not currently joining, don't rejoin
    if (hasJoinedRef.current && currentRoomIdRef.current === roomId && !isJoiningRef.current) {
      return;
    }

    // If already joining, don't start another join
    if (isJoiningRef.current && currentRoomIdRef.current === roomId) {
      return;
    }

    // If roomId changed, clean up previous room first
    if (currentRoomIdRef.current && currentRoomIdRef.current !== roomId && listenersSetupRef.current) {
      const oldRoomId = currentRoomIdRef.current;
      emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId: oldRoomId });
      roomApi.leaveRoom(oldRoomId).catch(() => {});

      // Remove all event listeners
      off(SOCKET_EVENTS.ROOM_JOINED);
      off(SOCKET_EVENTS.PARTICIPANT_JOINED);
      off(SOCKET_EVENTS.PARTICIPANT_LEFT);
      off(SOCKET_EVENTS.PARTICIPANTS_ADDED);
      off(SOCKET_EVENTS.ROOM_UPDATED);

      hasJoinedRef.current = false;
      listenersSetupRef.current = false;
    }

    // Mark as joining
    isJoiningRef.current = true;
    currentRoomIdRef.current = roomId;
    setIsLoading(true);

    const doJoin = async () => {
      try {
        console.log('[ChatRoomPage] Attempting to join room:', roomId);
        
        const roomData = await roomApi.joinRoom(roomId);
        console.log('[ChatRoomPage] API response:', roomData);
        
        setIsLoading(false);
        setError(null);
        
        if (roomData && (roomData.id || roomData.room?.id || roomData.roomId)) {
          const roomDataId = roomData.id || roomData.room?.id || roomData.roomId;
          const actualRoomData = roomData.room || roomData;
          
          setRoom(actualRoomData);
          
          const participantsData = actualRoomData?.participants || roomData?.participants || [];
          if (participantsData.length > 0) {
            const serverParticipants = participantsData.map((p) => ({
              id: p.user?.id || p.userId || p.id,
              userId: p.user?.id || p.userId || p.id,
              name: p.user?.username || p.username || p.name,
              avatarUrl: p.user?.avatarUrl || p.avatarUrl || p.avatar,
              status: p.status || p.user?.status || 'ONLINE',
              isMuted: p.muted || false,
              videoOff: !p.videoOn || false,
              role: p.role,
            }));
            
            setParticipantsSafe(serverParticipants);
          }
        } else {
          console.warn('[ChatRoomPage] Invalid or missing room data from API:', roomData);
          try {
            const fetchedRoom = await roomApi.getRoom(roomId);
            if (fetchedRoom && fetchedRoom.id) {
              setRoom(fetchedRoom);
              const participantsData = fetchedRoom?.participants || [];
              if (participantsData.length > 0) {
                const serverParticipants = participantsData.map((p) => ({
                  id: p.user?.id || p.userId || p.id,
                  userId: p.user?.id || p.userId || p.id,
                  name: p.user?.username || p.username || p.name,
                  avatarUrl: p.user?.avatarUrl || p.avatarUrl || p.avatar,
                  status: p.status || p.user?.status || 'ONLINE',
                  isMuted: p.muted || false,
                  videoOff: !p.videoOn || false,
                  role: p.role,
                }));
                setParticipantsSafe(serverParticipants);
              }
            }
          } catch (fetchErr) {
            console.error('[ChatRoomPage] Failed to fetch room as fallback:', fetchErr);
          }
        }
        
        emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
        hasJoinedRef.current = true;
      } catch (e) {
        console.error('[ChatRoomPage] Error joining room:', e);
        const errorMessage = e.response?.data?.message || e.message || 'Failed to join room';
        setError(errorMessage);
        setIsLoading(false);
        
        try {
          emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
        } catch (socketErr) {
          console.error('[ChatRoomPage] Error emitting socket join:', socketErr);
        }
        
        hasJoinedRef.current = true;
      } finally {
        isJoiningRef.current = false;
      }
    };
    doJoin();

    // Participant management functions
    const upsertParticipant = (p) => {
      setParticipantsSafe((prev) => {
        const idx = prev.findIndex((x) => (x.id || x.userId) === (p.id || p.userId));
        if (idx >= 0) {
          const copy = prev.slice();
          copy[idx] = { ...copy[idx], ...p };
          return copy;
        }
        return [...prev, p];
      });
    };

    const removeParticipant = (id) => {
      setParticipantsSafe((prev) => prev.filter((x) => (x.id || x.userId) !== id));
    };

    // Event handlers
    const handleRoomJoined = (payload) => {
      const roomData = payload?.room;
      if (roomData && roomData.id === roomId) {
        setRoom(roomData);
        setIsLoading(false);
        setError(null);

        const serverParticipants = (roomData?.participants || []).map((p) => ({
          id: p.user?.id || p.id,
          userId: p.user?.id || p.id,
          name: p.user?.username || p.username,
          avatarUrl: p.user?.avatarUrl || p.avatarUrl,
          status: p.status || 'ONLINE',
          isMuted: p.muted || false,
          videoOff: !p.videoOn || false,
        }));

        if (serverParticipants.length) {
          setParticipantsSafe((prev) => {
            const byId = new Map(prev.map((x) => [x.userId || x.id, x]));
            return serverParticipants.map((sp) => ({ ...byId.get(sp.userId), ...sp }));
          });
        }
      }
    };

    const handleParticipantJoined = (data) => {
      const p = data?.participant;
      if (!p || data.roomId !== roomId) return;

      upsertParticipant({
        id: p.user?.id || p.id,
        userId: p.user?.id || p.id,
        name: p.user?.username || p.username,
        avatarUrl: p.user?.avatarUrl || p.avatarUrl,
        status: p.status || 'ONLINE',
      });
    };

    const handleParticipantLeft = (data) => {
      if (data.roomId !== roomId) return;
      const id = data?.userId;
      if (!id) return;
      removeParticipant(id);
    };

    const handleParticipantsAdded = (data) => {
      if (data.roomId !== roomId) return;
      const added = data?.participants || [];
      if (!added.length) return;
      added.forEach((p) => {
        upsertParticipant({
          id: p.id,
          userId: p.id,
          name: p.username,
          status: 'ONLINE',
        });
      });
    };

    const handleRoomUpdated = (data) => {
      if (data?.roomId === roomId || data?.room?.id === roomId) {
        if (data.room) {
          setRoom(data.room);
          
          const serverParticipants = (data.room?.participants || []).map((p) => ({
            id: p.user?.id || p.id || p.userId,
            userId: p.user?.id || p.id || p.userId,
            name: p.user?.username || p.username || p.name,
            avatarUrl: p.user?.avatarUrl || p.avatarUrl || p.avatar,
            status: p.status || p.user?.status || 'ONLINE',
            isMuted: p.muted || false,
            videoOff: !p.videoOn || false,
            role: p.role,
          }));
          
          if (serverParticipants.length) {
            setParticipantsSafe((prev) => {
              const byId = new Map(prev.map((x) => [x.userId || x.id, x]));
              return serverParticipants.map((sp) => ({ ...byId.get(sp.userId), ...sp }));
            });
          }
        } else if (data.updates) {
          setRoom((prevRoom) => ({ ...prevRoom, ...data.updates }));
        }
      }
    };

    // Set up listeners only once per room
    if (!listenersSetupRef.current) {
      on(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
      on(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
      on(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
      on(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleParticipantsAdded);
      on(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
      listenersSetupRef.current = true;
    }

    return () => {
      // Only cleanup if we're actually leaving this room
      if (currentRoomIdRef.current === roomId) {
        emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
        roomApi.leaveRoom(roomId).catch(() => {});
        off(SOCKET_EVENTS.ROOM_JOINED, handleRoomJoined);
        off(SOCKET_EVENTS.PARTICIPANT_JOINED, handleParticipantJoined);
        off(SOCKET_EVENTS.PARTICIPANT_LEFT, handleParticipantLeft);
        off(SOCKET_EVENTS.PARTICIPANTS_ADDED, handleParticipantsAdded);
        off(SOCKET_EVENTS.ROOM_UPDATED, handleRoomUpdated);
        hasJoinedRef.current = false;
        listenersSetupRef.current = false;
      }
    };
  }, [roomId, emit, setParticipantsSafe, on, off]);

  // Ensure participants are unique
  const uniqueParticipants = useMemo(() => {
    const seen = new Set();
    return (participants || []).filter((p) => {
      const id = p?.user?.id || p.userId || p.id;
      if (!id) return false;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [participants]);

  // Show loading state
  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Joining room...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Show error state
  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-96">
          <div className="text-red-500 text-xl mb-4">{error}</div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-white">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-gray-900 truncate">
              {room?.name || 'Chat Room'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50 transition-colors"
              title="Add people"
            >
              Add People
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Chat Panel */}
          <div className="flex-1 min-h-0 flex flex-col">
            <ChatPanel
              roomId={roomId}
              messages={messages}
              onSendMessage={sendMessage}
              participants={uniqueParticipants}
            />
          </div>

          {/* Right sidebar */}
          <div className="md:w-96 w-full border-t md:border-t-0 md:border-l bg-white flex flex-col min-h-0">
            {/* Room Details and Participants */}
            <div className="border-b overflow-y-auto">
              {room && <RoomDetailsPanel room={room} participants={uniqueParticipants} />}
              {uniqueParticipants.length > 0 && (
                <ParticipantsList
                  participants={uniqueParticipants}
                  currentUserId={user?.id}
                  roomId={roomId}
                  onParticipantRemoved={() => {}}
                />
              )}
            </div>
          </div>
        </div>

        {/* Invite Modal */}
        {showInviteModal && (
          <InviteParticipantsModal
            isOpen={showInviteModal}
            onClose={() => setShowInviteModal(false)}
            roomId={roomId}
            existingParticipantIds={uniqueParticipants.map((p) => p.userId || p.id)}
            onParticipantsAdded={() => {
              setShowInviteModal(false);
            }}
          />
        )}
      </div>
    </AppLayout>
  );
};

export default ChatRoomPage;

