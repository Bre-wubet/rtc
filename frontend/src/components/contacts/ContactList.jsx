/**
 * ContactList Component
 * Displays a list of contacts with action buttons (Voice Call, Video Call, Chat)
 */
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../shared/Avatar.jsx';
import VoiceCallButton from '../call/VoiceCallButton.jsx';
import VideoCallButton from '../call/VideoCallButton.jsx';
import Button from '../shared/Button.jsx';
import roomApi from '../../api/roomApi.js';

const ContactList = ({ contacts = [], isLoading = false, onRefresh }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, ONLINE, AWAY, BUSY, IN_CALL
  const [startingChat, setStartingChat] = useState(null);

  // Filter and search contacts
  const filteredContacts = useMemo(() => {
    let filtered = contacts;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (contact) =>
          contact.username?.toLowerCase().includes(query) ||
          contact.email?.toLowerCase().includes(query)
      );
    }

    // Filter by status
    if (filterStatus !== 'ALL') {
      filtered = filtered.filter((contact) => contact.status === filterStatus);
    }

    // Sort by online status first, then by username
    return filtered.sort((a, b) => {
      if (a.isOnline !== b.isOnline) {
        return b.isOnline ? 1 : -1;
      }
      return (a.username || '').localeCompare(b.username || '');
    });
  }, [contacts, searchQuery, filterStatus]);

  // Handle starting a chat
  const handleStartChat = async (contactId) => {
    setStartingChat(contactId);
    try {
      // Check if a ONE_TO_ONE room already exists with this user
      // For now, create a new room - in production, you might want to check for existing rooms first
      const room = await roomApi.createRoom({
        name: null,
        type: 'ONE_TO_ONE',
        isPrivate: true,
        participantIds: [contactId],
      });

      // Navigate to the chat room
      navigate(`/chat/${room.id}`);
    } catch (error) {
      console.error('Error starting chat:', error);
      alert('Failed to start chat. Please try again.');
    } finally {
      setStartingChat(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Contacts</h2>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
              title="Refresh contacts"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Status</option>
            <option value="ONLINE">Online</option>
            <option value="AWAY">Away</option>
            <option value="BUSY">Busy</option>
            <option value="IN_CALL">In Call</option>
            <option value="IDLE">Idle</option>
          </select>
        </div>

        {/* Contacts Count */}
        {filteredContacts.length > 0 && (
          <div className="mt-3 text-xs text-gray-500">
            {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''} found
          </div>
        )}
      </div>

      {/* Contacts List */}
      <div className="max-h-96 overflow-y-auto">
        {filteredContacts.length === 0 ? (
          <div className="p-8 text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p className="text-gray-600 mb-2">
              {searchQuery || filterStatus !== 'ALL'
                ? 'No contacts found'
                : 'No contacts available'}
            </p>
            <p className="text-sm text-gray-500">
              {searchQuery || filterStatus !== 'ALL'
                ? 'Try adjusting your search or filters'
                : 'Contacts will appear here once you interact with other users'}
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredContacts.map((contact) => (
              <ContactItem
                key={contact.id}
                contact={contact}
                onStartChat={handleStartChat}
                isStartingChat={startingChat === contact.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Contact Item Component
const ContactItem = ({ contact, onStartChat, isStartingChat }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'ONLINE':
        return 'bg-green-500';
      case 'AWAY':
        return 'bg-yellow-500';
      case 'BUSY':
      case 'IN_CALL':
        return 'bg-red-500';
      case 'IDLE':
        return 'bg-gray-400';
      default:
        return 'bg-gray-300';
    }
  };

  return (
    <div className="p-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <Avatar
            src={contact.avatarUrl}
            name={contact.username}
            size="md"
            status={contact.status}
          />
          {contact.isOnline && (
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 ${getStatusColor(contact.status)} rounded-full border-2 border-white`}
              title={contact.status || 'Online'}
            ></span>
          )}
        </div>

        {/* Contact Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-gray-900 truncate">{contact.username || 'Unknown'}</h3>
            {contact.statusMessage && (
              <span className="text-xs text-gray-500 truncate" title={contact.statusMessage}>
                • {contact.statusMessage}
              </span>
            )}
          </div>
          {contact.email && (
            <p className="text-sm text-gray-500 truncate">{contact.email}</p>
          )}
          <div className="flex items-center gap-4 mt-2">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              contact.isOnline 
                ? 'bg-green-100 text-green-700' 
                : 'bg-gray-100 text-gray-600'
            }`}>
              {contact.isOnline ? 'Online' : 'Offline'}
            </span>
            {contact.lastSeen && !contact.isOnline && (
              <span className="text-xs text-gray-500">
                Last seen {new Date(contact.lastSeen).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 flex-shrink-0">
          <div className="flex gap-2">
            <VoiceCallButton targetUserId={contact.id} size="sm" />
            <VideoCallButton targetUserId={contact.id} size="sm" />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onStartChat(contact.id)}
            disabled={isStartingChat}
            isLoading={isStartingChat}
            className="w-full whitespace-nowrap"
          >
            {isStartingChat ? (
              'Starting...'
            ) : (
              <>
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Chat
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ContactList;
