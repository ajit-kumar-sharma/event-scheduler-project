import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { 
  Video, 
  Save, 
  ArrowLeft, 
  AlertCircle, 
  Clock, 
  Mail, 
  Paperclip, 
  Link2,
  Calendar,
  CloudLightning
} from 'lucide-react';

const MeetingForm = () => {
  const { eventId, id } = useParams(); // id is the meetingId (exists if editing)
  const isEditMode = !!id;
  
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  
  const [formData, setFormData] = useState({
    meeting_link: '',
    duration: 30,
    status: 'scheduled',
    meeting_type: 'Google Meet',
    emails_text: ''
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);

  // Fetch Event details (and Meeting details if editing) on mount
  useEffect(() => {
    const loadFormData = async () => {
      try {
        setFetching(true);
        // Load parent event info
        const eventRes = await API.get(`/events/${eventId}`);
        setEvent(eventRes.data);

        // Verify event ownership
        if (eventRes.data.user_id !== user?.id) {
          navigate('/events');
          return;
        }

        if (isEditMode) {
          // Find this specific meeting from event meetings
          const meeting = eventRes.data.meetings?.find(m => m.id === parseInt(id, 10));
          if (!meeting) {
            navigate(`/events/${eventId}`);
            return;
          }

          // Convert participants array back to comma-separated emails
          const emailsText = meeting.participants?.map(p => p.email).join(', ') || '';

          // Determine meeting type from link
          let detectedType = 'Custom Link';
          if (meeting.meeting_link.includes('meet.google.com')) detectedType = 'Google Meet';
          else if (meeting.meeting_link.includes('zoom.us')) detectedType = 'Zoom';
          else if (meeting.meeting_link.includes('teams.microsoft.com')) detectedType = 'MS Teams';

          setFormData({
            meeting_link: meeting.meeting_link || '',
            duration: meeting.duration || 30,
            status: meeting.status || 'scheduled',
            meeting_type: detectedType,
            emails_text: emailsText
          });
        }
        setError(null);
      } catch (err) {
        console.error('Error loading meeting form details:', err);
        setError('Failed to load event or meeting configurations.');
      } finally {
        setFetching(false);
      }
    };

    loadFormData();
  }, [eventId, id, isEditMode, user, navigate]);

  // Handle meeting type change to auto-populate mock links
  const handleTypeChange = (e) => {
    const type = e.target.value;
    let autoLink = formData.meeting_link;

    if (type === 'Google Meet') {
      autoLink = `https://meet.google.com/mock-${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 5)}`;
    } else if (type === 'Zoom') {
      autoLink = `https://zoom.us/j/${Math.floor(100000000 + Math.random() * 900000000)}`;
    } else if (type === 'MS Teams') {
      autoLink = 'https://teams.microsoft.com/l/meetup-join/mock-id';
    }

    setFormData({
      ...formData,
      meeting_type: type,
      meeting_link: autoLink
    });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { meeting_link, duration, status, emails_text } = formData;

    if (!meeting_link || !duration) {
      setError('Meeting link and duration are required');
      return;
    }

    setLoading(true);
    setError(null);

    // Split emails by comma or space
    const emailsList = emails_text
      .split(/[,;\s]+/)
      .map(email => email.trim())
      .filter(email => email !== '' && email.includes('@'));

    const meetingPayload = {
      meeting_link,
      duration: parseInt(duration, 10),
      status,
      participantEmails: emailsList
    };

    try {
      let activeMeetingId = null;

      if (isEditMode) {
        await API.put(`/events/${eventId}/meetings/${id}`, meetingPayload);
        activeMeetingId = id;
      } else {
        const res = await API.post(`/events/${eventId}/meetings`, meetingPayload);
        activeMeetingId = res.data.meeting.id;
      }

      // If a file is selected for upload, upload it to the attachments endpoint
      if (selectedFile && activeMeetingId) {
        const fileFormData = new FormData();
        fileFormData.append('file', selectedFile);
        
        await API.post(`/meetings/${activeMeetingId}/attachments`, fileFormData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      // Redirect back to event detail
      navigate(`/events/${eventId}`);
    } catch (err) {
      console.error('Error submitting meeting details:', err);
      setError(err.response?.data?.message || 'Failed to save meeting parameters.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-6 w-20 bg-slate-800 rounded"></div>
        <div className="h-10 bg-slate-800 rounded-lg"></div>
        <div className="h-60 bg-slate-800 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      
      {/* Back navigation */}
      <Link 
        to={`/events/${eventId}`} 
        className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        <span>Cancel & Back</span>
      </Link>

      {/* Parent Event reference card */}
      {event && (
        <div className="glass-panel p-5 border-slate-800 bg-slate-900/30 flex items-center justify-between text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-500 uppercase tracking-wider">Parent Event Reference</p>
            <h3 className="text-sm font-bold text-white mt-1">{event.title}</h3>
          </div>
          <div className="text-right flex flex-col items-end space-y-1">
            <span className="flex items-center space-x-1">
              <Calendar className="h-3 w-3 text-indigo-400" />
              <span>{new Date(event.date).toLocaleDateString()}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="h-3 w-3 text-indigo-400" />
              <span>{event.time.slice(0, 5)}</span>
            </span>
          </div>
        </div>
      )}

      {/* Form Container */}
      <div className="glass-panel p-6 md:p-8 relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-indigo-600/15 p-2.5 rounded-xl border border-indigo-500/30">
            <Video className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {isEditMode ? 'Edit Meeting Session' : 'Schedule Virtual Meeting'}
            </h1>
            <p className="text-slate-400 text-xs mt-0.5">
              Enter call configurations. Submitting notifies participants via AWS SNS.
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-start space-x-3 text-rose-400 text-sm mb-6">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Meeting Type Selection */}
            <div className="flex flex-col">
              <label htmlFor="meeting_type" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                Meeting Platform
              </label>
              <select
                id="meeting_type"
                name="meeting_type"
                value={formData.meeting_type}
                onChange={handleTypeChange}
                className="w-full glass-input"
              >
                <option value="Google Meet" className="bg-slate-900">Google Meet</option>
                <option value="Zoom" className="bg-slate-900">Zoom Call</option>
                <option value="MS Teams" className="bg-slate-900">MS Teams</option>
                <option value="Custom Link" className="bg-slate-900">Custom Link</option>
              </select>
            </div>

            {/* Duration */}
            <div className="flex flex-col">
              <label htmlFor="duration" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
                <Clock className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Duration (mins) <span className="text-rose-500">*</span>
              </label>
              <input
                id="duration"
                name="duration"
                type="number"
                min="5"
                max="480"
                required
                value={formData.duration}
                onChange={handleChange}
                className="w-full glass-input"
              />
            </div>

            {/* Status */}
            <div className="flex flex-col">
              <label htmlFor="status" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full glass-input"
              >
                <option value="scheduled" className="bg-slate-900">Scheduled</option>
                <option value="completed" className="bg-slate-900">Completed</option>
                <option value="cancelled" className="bg-slate-900">Cancelled</option>
              </select>
            </div>

          </div>

          {/* Meeting Link URL */}
          <div className="flex flex-col">
            <label htmlFor="meeting_link" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
              <Link2 className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Video Call Link / URL <span className="text-rose-500">*</span>
            </label>
            <input
              id="meeting_link"
              name="meeting_link"
              type="text"
              required
              placeholder="https://meet.google.com/abc-defg-hij"
              value={formData.meeting_link}
              onChange={handleChange}
              className="w-full glass-input font-mono text-xs"
            />
          </div>

          {/* Participant Emails */}
          <div className="flex flex-col">
            <label htmlFor="emails_text" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
              <Mail className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Invite Participants
            </label>
            <textarea
              id="emails_text"
              name="emails_text"
              rows="3"
              placeholder="Enter email addresses separated by commas (e.g. participant1@domain.com, participant2@domain.com)"
              value={formData.emails_text}
              onChange={handleChange}
              className="w-full glass-input text-xs"
            ></textarea>
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center bg-slate-900/40 p-2 rounded-lg border border-slate-900">
              <CloudLightning className="h-3.5 w-3.5 text-violet-400 mr-1 shrink-0" />
              <span>Inviting emails triggers an AWS SNS Subscribe call. Recipients will get a confirmation request.</span>
            </span>
          </div>

          {/* File attachment (For creation mode or general additions) */}
          <div className="flex flex-col border-t border-slate-850/80 pt-4">
            <label htmlFor="attachment" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
              <Paperclip className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Attach Document / Handout
            </label>
            <input
              type="file"
              id="attachment"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-400
                file:mr-4 file:py-2 file:px-4
                file:rounded-xl file:border-0
                file:text-xs file:font-semibold
                file:bg-slate-800 file:text-indigo-400
                file:hover:bg-slate-700 hover:cursor-pointer"
            />
            <span className="text-[10px] text-slate-500 mt-1.5 flex items-center bg-slate-900/40 p-2 rounded-lg border border-slate-900">
              <CloudLightning className="h-3.5 w-3.5 text-indigo-400 mr-1 shrink-0" />
              <span>Uploaded documents are saved to AWS S3 bucket storage. The public link is stored in DB.</span>
            </span>
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-slate-800/80">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center space-x-2 w-full py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{isEditMode ? 'Update Meeting Session' : 'Save Meeting & Alert Invitees'}</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default MeetingForm;
