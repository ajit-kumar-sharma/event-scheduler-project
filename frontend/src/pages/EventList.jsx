import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { Search, Calendar, MapPin, Clock, Tag, Plus, User, Eye } from 'lucide-react';

const CATEGORIES = ['All', 'General', 'Meeting', 'Workshop', 'Interview', 'Conference', 'Social'];

const EventList = () => {
  const { user } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [date, setDate] = useState('');
  const [error, setError] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (category && category !== 'All') params.category = category;
      if (date) params.date = date;

      const res = await API.get('/events', { params });
      setEvents(res.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching events:', err);
      setError('Failed to fetch events. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch events when filters change
  useEffect(() => {
    fetchEvents();
  }, [category, date]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEvents();
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setDate('');
  };

  // Run initial fetch or filter reset fetch
  useEffect(() => {
    if (!search && category === 'All' && !date) {
      fetchEvents();
    }
  }, [search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Browse Events</h1>
          <p className="text-slate-400 mt-1">Search, filter, and view virtual scheduled meetings and assemblies.</p>
        </div>
        <Link
          to="/events/new"
          className="flex items-center justify-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 px-4 rounded-xl transition-all shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" />
          <span>New Event</span>
        </Link>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Filter and Search Panel */}
      <div className="glass-panel p-5">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          
          {/* Search box */}
          <div className="flex flex-col md:col-span-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Search Events</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by title or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full glass-input pl-10"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="flex flex-col">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full glass-input"
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat} className="bg-slate-900 text-slate-100">{cat}</option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div className="flex flex-col">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full glass-input"
            />
          </div>
          
        </form>

        <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-800/80">
          <button
            onClick={fetchEvents}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-5 rounded-lg text-sm transition-colors cursor-pointer"
          >
            Apply Filters
          </button>
          
          {(search || category !== 'All' || date) && (
            <button
              onClick={clearFilters}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Events List Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse h-64 bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-20 glass-panel">
          <Calendar className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">No Events Found</h3>
          <p className="text-slate-400 text-sm mt-1">Try resetting your search query or filters.</p>
          <button
            onClick={clearFilters}
            className="mt-4 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-indigo-400 border border-slate-700 py-2 px-4 rounded-xl transition-all"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const isOwner = event.user_id === user?.id;
            return (
              <div 
                key={event.id}
                className="glass-card p-6 flex flex-col justify-between hover:scale-[1.02] transform duration-300 relative group overflow-hidden"
              >
                {/* Visual Accent */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                <div className="space-y-4">
                  {/* Category & Owner Badge */}
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <Tag className="h-3.5 w-3.5 mr-1" />
                      {event.category}
                    </span>
                    {isOwner && (
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        Owner
                      </span>
                    )}
                  </div>

                  {/* Title and Description */}
                  <div>
                    <h3 className="text-xl font-bold text-white leading-tight group-hover:text-indigo-400 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-slate-400 text-sm mt-2 line-clamp-3 leading-relaxed">
                      {event.description || 'No description provided.'}
                    </p>
                  </div>
                </div>

                {/* Details Section */}
                <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="flex items-center text-xs text-slate-400 space-x-2">
                    <Calendar className="h-4 w-4 text-indigo-400" />
                    <span>{new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center text-xs text-slate-400 space-x-2">
                    <Clock className="h-4 w-4 text-indigo-400" />
                    <span>{event.time.slice(0, 5)}</span>
                  </div>
                  {event.location && (
                    <div className="flex items-center text-xs text-slate-400 space-x-2">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      <span className="truncate">{event.location}</span>
                    </div>
                  )}
                  <div className="flex items-center text-xs text-slate-400 space-x-2">
                    <User className="h-4 w-4 text-indigo-400" />
                    <span className="truncate">Organized by: <span className="font-semibold text-slate-300">{event.owner_name}</span></span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6">
                  <Link
                    to={`/events/${event.id}`}
                    className="flex items-center justify-center space-x-2 w-full text-sm font-semibold bg-slate-900/60 hover:bg-indigo-600/20 text-slate-200 hover:text-indigo-400 py-2.5 rounded-xl border border-slate-800 hover:border-indigo-500/30 transition-all cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    <span>View Details</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventList;
