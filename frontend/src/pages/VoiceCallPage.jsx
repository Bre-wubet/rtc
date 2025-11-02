/**
 * VoiceCallPage
 * Dedicated page for voice-only calls
 */
import VideoCallRoom from '../components/call/VideoCallRoom.jsx';

const VoiceCallPage = () => {
  // VoiceCallPage is essentially VideoCallRoom but configured for voice-only
  // The VideoCallRoom component will detect the call type and disable video
  return <VideoCallRoom />;
};

export default VoiceCallPage;

