import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { Calendar, Save, ArrowLeft, AlertCircle, Tag, MapPin, Clock, FileText } from 'lucide-react';

const CATEGORIES = ['General', 'Meeting', 'Workshop', 'Interview', 'Conference', 'Social'];

const EventForm = () => {
  const { id } = useParams(); // exists if editing
  const isEditMode = !!id;
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    category: 'General'
  });
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isEditMode) {
      const fetchEvent = async () => {
        try {
          const res = await API.get(`/events/${id}`);
          const event = res.data;
          
          // Verify ownership
          if (event.user_id !== user?.id) {
            navigate('/events');
            return;
          }

          // Format date to YYYY-MM-DD for date input
          const formattedDate = event.date ? new Date(event.date).toISOString().split('T')[0] : '';
          
          setFormData({
            title: event.title || '',
            description: event.description || '',
            date: formattedDate,
            time: event.time || '',
            location: event.location || '',
            category: event.category || 'General'
          });
        } catch (err) {
          console.error('Error fetching event for edit:', err);
          setError('Failed to load event details.');
        } finally {
          setFetching(false);
        }
      };

      fetchEvent();
    }
  }, [id, isEditMode, user, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { title, date, time } = formData;

    if (!title || !date || !time) {
      setError('Please fill in all required fields (Title, Date, Time)');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (isEditMode) {
        await API.put(`/events/${id}`, formData);
        navigate(`/events/${id}`);
      } else {
        const res = await API.post('/events', formData);
        navigate(`/events/${res.data.event.id}`);
      }
    } catch (err) {
      console.error('Error saving event:', err);
      setError(err.response?.data?.message || 'Failed to save event. Please check inputs.');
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
      
      {/* Back button */}
      <Link 
        to={isEditMode ? `/events/${id}` : '/events'} 
        className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        <span>Cancel</span>
      </Link>

      <div className="glass-panel p-6 md:p-8 relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-indigo-600/15 p-2.5 rounded-xl border border-indigo-500/30">
            <Calendar className="h-6 w-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {isEditMode ? 'Edit Event Details' : 'Schedule New Event'}
            </h1>
            <p className="text-slate-400 text-xs mt-0.5">
              Fill in the scheduling block details below to organize your session.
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
          
          {/* Title */}
          <div className="flex flex-col">
            <label htmlFor="title" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Event Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              placeholder="e.g. Weekly Tech Sync or Q3 Planning"
              value={formData.title}
              onChange={handleChange}
              className="w-full glass-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category */}
            <div className="flex flex-col">
              <label htmlFor="category" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
                <Tag className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Category
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full glass-input"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat} className="bg-slate-900 text-slate-100">{cat}</option>
                ))}
              </select>
            </div>

            {/* Location */}
            <div className="flex flex-col">
              <label htmlFor="location" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
                <MapPin className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Location
              </label>
              <input
                id="location"
                name="location"
                type="text"
                placeholder="e.g. Zoom link or HQ Room 4B"
                value={formData.location}
                onChange={handleChange}
                className="w-full glass-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Date */}
            <div className="flex flex-col">
              <label htmlFor="date" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
                <Calendar className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="date"
                name="date"
                type="date"
                required
                value={formData.date}
                onChange={handleChange}
                className="w-full glass-input"
              />
            </div>

            {/* Time */}
            <div className="flex flex-col">
              <label htmlFor="time" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
                <Clock className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="time"
                name="time"
                type="time"
                required
                value={formData.time}
                onChange={handleChange}
                className="w-full glass-input"
              />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col">
            <label htmlFor="description" className="text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center">
              <FileText className="h-3.5 w-3.5 mr-1 text-indigo-400" /> Description
            </label>
            <textarea
              id="description"
              name="description"
              rows="4"
              placeholder="Provide a summary detailing the meeting objectives and agenda..."
              value={formData.description}
              onChange={handleChange}
              className="w-full glass-input"
            ></textarea>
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
                  <span>{isEditMode ? 'Update Event Block' : 'Schedule Event'}</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default EventForm;
