import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Tag, 
  User, 
  Edit, 
  Trash2, 
  Video, 
  Plus,
  Users,
  Paperclip,
  Upload,
  ExternalLink,
  ChevronLeft,
  Mail,
  CloudLightning,
  AlertTriangle
} from 'lucide-react';

const EventDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Inline forms state
  const [newParticipant, setNewParticipant] = useState({ name: '', email: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [actionLoading, setActionLoading] = useState({ type: '', id: null });

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/events/${id}`);
      setEvent(res.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching event details:', err);
      setError('Failed to fetch event details. It might have been deleted.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const handleDeleteEvent = async () => {
    if (!window.confirm('Are you sure you want to delete this event? This will delete all scheduled meetings and alerts.')) {
      return;
    }

    try {
      await API.delete(`/events/${id}`);
      navigate('/events');
    } catch (err) {
      console.error('Error deleting event:', err);
      alert(err.response?.data?.message || 'Failed to delete event');
    }
  };

  const handleDeleteMeeting = async (meetingId) => {
    if (!window.confirm('Are you sure you want to cancel and delete this meeting? Participants will be notified via AWS SNS.')) {
      return;
    }

    try {
      setActionLoading({ type: 'delete-meeting', id: meetingId });
      await API.delete(`/events/${event.id}/meetings/${meetingId}`);
      await fetchEventDetails(); // Reload state
    } catch (err) {
      console.error('Error deleting meeting:', err);
      alert(err.response?.data?.message || 'Failed to delete meeting');
    } finally {
      setActionLoading({ type: '', id: null });
    }
  };

  const handleAddParticipant = async (e, meetingId) => {
    e.preventDefault();
    const { name, email } = newParticipant;
    if (!email) return;

    try {
      setActionLoading({ type: 'add-participant', id: meetingId });
      await API.post(`/meetings/${meetingId}/participants`, { name, email });
      setNewParticipant({ name: '', email: '' });
      await fetchEventDetails(); // Reload state
    } catch (err) {
      console.error('Error adding participant:', err);
      alert(err.response?.data?.message || 'Failed to add participant');
    } finally {
      setActionLoading({ type: '', id: null });
    }
  };

  const handleFileUpload = async (e, meetingId) => {
    e.preventDefault();
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      setActionLoading({ type: 'upload-file', id: meetingId });
      await API.post(`/meetings/${meetingId}/attachments`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setSelectedFile(null);
      // Reset input element
      document.getElementById(`file-input-${meetingId}`).value = '';
      await fetchEventDetails(); // Reload state
    } catch (err) {
      console.error('Error uploading file:', err);
      alert(err.response?.data?.message || 'Failed to upload file');
    } finally {
      setActionLoading({ type: '', id: null });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-6 w-20 bg-slate-800 rounded"></div>
        <div className="h-12 w-96 bg-slate-800 rounded-lg"></div>
        <div className="h-40 bg-slate-800 rounded-xl"></div>
        <div className="h-60 bg-slate-800 rounded-xl"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="glass-panel p-10 max-w-md mx-auto">
          <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white">Event Unavailable</h3>
          <p className="text-slate-400 text-sm mt-2">{error || 'Event could not be loaded.'}</p>
          <Link to="/events" className="mt-6 inline-flex items-center text-xs font-semibold bg-slate-800 text-indigo-400 border border-slate-700 py-2.5 px-4 rounded-xl hover:bg-slate-700">
            <ChevronLeft className="h-4 w-4 mr-1" /> Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = event.user_id === user?.id;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      
      {/* Back navigation */}
      <Link to="/events" className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white transition-colors">
        <ChevronLeft className="h-4 w-4 mr-1" />
        <span>Back to Events List</span>
      </Link>

      {/* Event Details Card */}
      <div className="glass-panel p-6 md:p-8 space-y-6 relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Tag className="h-3.5 w-3.5 mr-1 inline" />
                {event.category}
              </span>
              {isOwner && (
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  You organized this event
                </span>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{event.title}</h1>
            <p className="text-slate-400 text-sm leading-relaxed max-w-2xl">{event.description || 'No description provided.'}</p>
          </div>

          {/* Owner Actions */}
          {isOwner && (
            <div className="flex items-center space-x-3 shrink-0">
              <Link
                to={`/events/${event.id}/edit`}
                className="flex items-center space-x-1 text-xs font-semibold bg-slate-900/60 hover:bg-slate-800 text-slate-200 py-2.5 px-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Link>
              <button
                onClick={handleDeleteEvent}
                className="flex items-center space-x-1 text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 py-2.5 px-4 rounded-xl border border-rose-500/20 hover:border-rose-500/30 transition-all cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-slate-800/80 text-sm text-slate-300">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Date</p>
              <p className="font-medium mt-0.5">{new Date(event.date).toLocaleDateString()}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Time</p>
              <p className="font-medium mt-0.5">{event.time.slice(0, 5)}</p>
            </div>
          </div>
          {event.location && (
            <div className="flex items-center space-x-2">
              <MapPin className="h-5 w-5 text-indigo-400" />
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Location / Base</p>
                <p className="font-medium mt-0.5 truncate max-w-[150px]">{event.location}</p>
              </div>
            </div>
          )}
          <div className="flex items-center space-x-2">
            <User className="h-5 w-5 text-indigo-400" />
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Organizer</p>
              <p className="font-medium mt-0.5 truncate max-w-[150px]">{event.owner_name}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Meetings Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl font-bold text-white flex items-center space-x-2">
          <Video className="h-6 w-6 text-indigo-400" />
          <span>Scheduled Meetings ({event.meetings?.length || 0})</span>
        </h2>
        {isOwner && (
          <Link
            to={`/events/${event.id}/meetings/new`}
            className="flex items-center justify-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all shadow-md shadow-indigo-600/10 hover:-translate-y-0.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Schedule Virtual Call</span>
          </Link>
        )}
      </div>

      {/* Meetings List */}
      <div className="space-y-6">
        {(!event.meetings || event.meetings.length === 0) ? (
          <div className="text-center py-12 glass-panel border border-dashed border-slate-800">
            <Video className="h-10 w-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white">No Meetings Booked</h3>
            <p className="text-slate-400 text-sm mt-1">This event doesn't have any virtual video calls scheduled yet.</p>
            {isOwner && (
              <Link
                to={`/events/${event.id}/meetings/new`}
                className="mt-4 text-xs font-semibold text-indigo-400 underline hover:text-indigo-300"
              >
                Schedule the first meeting call now
              </Link>
            )}
          </div>
        ) : (
          event.meetings.map((meeting, index) => {
            const statusColors = {
              scheduled: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
              completed: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
              cancelled: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            };

            return (
              <div key={meeting.id} className="glass-panel p-6 space-y-6 border-slate-800/80 hover:border-slate-700 transition-all">
                {/* Meeting Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-lg font-bold text-white">Session Call #{index + 1}</h3>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${statusColors[meeting.status] || statusColors.scheduled}`}>
                        {meeting.status}
                      </span>
                    </div>
                    <div className="flex items-center text-xs text-slate-400 space-x-1">
                      <span>Duration:</span>
                      <span className="font-semibold text-slate-300">{meeting.duration} minutes</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2.5 shrink-0">
                    <a
                      href={meeting.meeting_link.startsWith('http') ? meeting.meeting_link : `https://${meeting.meeting_link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-3.5 rounded-lg shadow-md transition-all"
                    >
                      <span>Join Call Link</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {isOwner && (
                      <>
                        <Link
                          to={`/events/${event.id}/meetings/${meeting.id}/edit`}
                          className="p-2 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-850 transition-all"
                          title="Edit Meeting"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => handleDeleteMeeting(meeting.id)}
                          disabled={actionLoading.type === 'delete-meeting' && actionLoading.id === meeting.id}
                          className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 transition-all cursor-pointer"
                          title="Cancel Meeting"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Grid for Participants and Attachments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Column: Participants */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white flex items-center space-x-1.5">
                        <Users className="h-4 w-4 text-indigo-400" />
                        <span>Invited Participants ({meeting.participants?.length || 0})</span>
                      </h4>
                      <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                        <CloudLightning className="h-3 w-3 text-violet-400 mr-0.5" /> AWS SNS Alerts Active
                      </span>
                    </div>

                    {/* Participant Emails list */}
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {(!meeting.participants || meeting.participants.length === 0) ? (
                        <p className="text-xs text-slate-500 italic">No participants invited yet.</p>
                      ) : (
                        meeting.participants.map(part => (
                          <div key={part.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/40 border border-slate-800/40 text-xs">
                            <div className="flex items-center space-x-2 truncate">
                              <div className="w-6 h-6 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold text-[10px] shrink-0 border border-indigo-500/20">
                                {part.name.slice(0,2).toUpperCase()}
                              </div>
                              <span className="font-medium text-slate-200 truncate">{part.name}</span>
                            </div>
                            <span className="text-slate-400 font-mono truncate max-w-[150px]">{part.email}</span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Inline Add Participant Form (Owner only) */}
                    {isOwner && (
                      <form 
                        onSubmit={(e) => handleAddParticipant(e, meeting.id)}
                        className="flex items-center space-x-2 pt-2"
                      >
                        <div className="relative grow">
                          <input
                            type="email"
                            required
                            placeholder="Add email address..."
                            value={newParticipant.email}
                            onChange={(e) => setNewParticipant({ name: e.target.value.split('@')[0], email: e.target.value })}
                            className="w-full glass-input text-xs pl-8 py-1.5"
                          />
                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-500">
                            <Mail className="h-3.5 w-3.5" />
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={actionLoading.type === 'add-participant' && actionLoading.id === meeting.id}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-1.5 px-3 rounded-lg text-xs transition-colors shrink-0 cursor-pointer"
                        >
                          Invite
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Right Column: Attachments */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white flex items-center space-x-1.5">
                        <Paperclip className="h-4 w-4 text-indigo-400" />
                        <span>Meeting Attachments ({meeting.attachments?.length || 0})</span>
                      </h4>
                      <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                        <CloudLightning className="h-3 w-3 text-violet-400 mr-0.5" /> AWS S3 Storage
                      </span>
                    </div>

                    {/* Attachments List */}
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {(!meeting.attachments || meeting.attachments.length === 0) ? (
                        <p className="text-xs text-slate-500 italic">No files attached to this meeting.</p>
                      ) : (
                        meeting.attachments.map(file => (
                          <div key={file.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/40 border border-slate-800/40 text-xs">
                            <span className="text-slate-300 truncate pr-2 font-medium">{file.file_name}</span>
                            <a
                              href={file.s3_url.startsWith('http') ? file.s3_url : `http://localhost:5000${file.s3_url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center shrink-0"
                            >
                              <span>Download</span>
                              <ExternalLink className="h-2.5 w-2.5 ml-0.5" />
                            </a>
                          </div>
                        ))
                      )}
                    </div>

                    {/* File Attachment Upload (Owner only) */}
                    {isOwner && (
                      <form 
                        onSubmit={(e) => handleFileUpload(e, meeting.id)}
                        className="flex items-center space-x-2 pt-2 border-t border-slate-850/60"
                      >
                        <div className="relative grow">
                          <input
                            type="file"
                            id={`file-input-${meeting.id}`}
                            required
                            onChange={(e) => setSelectedFile(e.target.files[0])}
                            className="block w-full text-xs text-slate-400
                              file:mr-3 file:py-1 file:px-2.5
                              file:rounded-lg file:border-0
                              file:text-xs file:font-semibold
                              file:bg-slate-800 file:text-indigo-400
                              file:hover:bg-slate-700 hover:cursor-pointer"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={!selectedFile || (actionLoading.type === 'upload-file' && actionLoading.id === meeting.id)}
                          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-1.5 px-3 rounded-lg text-xs transition-colors shrink-0 flex items-center space-x-1 cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
                          <span>Upload</span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                {/* S3 / SNS logs debug hint (Simulating deployment context) */}
                <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-900 text-[10px] text-slate-500 font-mono space-y-1">
                  <p className="font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center">
                    <CloudLightning className="h-3 w-3 text-indigo-400 mr-1" />
                    <span>Cloud Deployment Log Tracer</span>
                  </p>
                  <p>S3 Target File: bucket-name.s3.amazonaws.com/filename</p>
                  <p>SNS Alert Hook: arn:aws:sns:us-east-1:123456789012:meeting-topic</p>
                  <p className="text-[9px] text-indigo-500/70">* In EC2 production, AWS SDK resolves roles without API Keys stored in source files.</p>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

export default EventDetail;
