import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { 
  Calendar, 
  Clock, 
  Video, 
  CheckSquare, 
  Plus, 
  List,
  ExternalLink,
  ArrowRight,
  MapPin
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({
    totalEvents: 0,
    todayEvents: 0,
    upcomingMeetings: 0,
    completedMeetings: 0
  });
  const [upcomingMeetingsList, setUpcomingMeetingsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const res = await API.get('/dashboard/stats');
        setStats(res.data.stats);
        setUpcomingMeetingsList(res.data.upcomingMeetingsList || []);
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
        setError('Failed to load dashboard metrics. Check your database connection.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="animate-pulse space-y-8">
          <div className="h-10 w-64 bg-slate-800 rounded-lg"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 bg-slate-800 rounded-2xl"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-96 bg-slate-800 rounded-2xl"></div>
            <div className="h-96 bg-slate-800 rounded-2xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Welcome, {user?.name}!
          </h1>
          <p className="text-slate-400 mt-1">
            Here's an overview of your events, scheduled meetings, and notifications.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/events/new"
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 px-4 rounded-xl transition-all shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            <span>Create Event</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Events" 
          value={stats.totalEvents} 
          icon={Calendar} 
          color="violet" 
        />
        <StatCard 
          title="Today's Events" 
          value={stats.todayEvents} 
          icon={Clock} 
          color="indigo" 
        />
        <StatCard 
          title="Upcoming Meetings" 
          value={stats.upcomingMeetings} 
          icon={Video} 
          color="emerald" 
        />
        <StatCard 
          title="Completed Meetings" 
          value={stats.completedMeetings} 
          icon={CheckSquare} 
          color="rose" 
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upcoming Meetings List (Left 2 columns) */}
        <div className="lg:col-span-2 glass-panel p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center space-x-2">
              <Video className="h-5 w-5 text-emerald-400" />
              <span>Upcoming Meeting Schedule</span>
            </h2>
            <Link to="/events" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1">
              <span>View All Events</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-4">
            {upcomingMeetingsList.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-800 rounded-xl">
                <Video className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm font-medium">No meetings scheduled for today or upcoming dates.</p>
                <Link to="/events/new" className="text-xs text-indigo-400 hover:underline mt-2 inline-block font-semibold">
                  Create an Event to schedule meetings
                </Link>
              </div>
            ) : (
              upcomingMeetingsList.map((meeting) => (
                <div 
                  key={meeting.id} 
                  className="glass-card p-5 hover:border-slate-700 hover:bg-slate-900/60 transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {meeting.event_category}
                      </span>
                      <span className="text-xs text-slate-500">•</span>
                      <span className="text-xs text-slate-400 font-medium">
                        {meeting.duration} minutes
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{meeting.event_title}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="flex items-center space-x-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{new Date(meeting.event_date).toLocaleDateString()}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3.5 w-3.5 text-indigo-400" />
                        <span>{meeting.event_time}</span>
                      </span>
                      {meeting.event_location && (
                        <span className="flex items-center space-x-1">
                          <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                          <span>{meeting.event_location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0">
                    <Link
                      to={`/events/${meeting.event_id}`}
                      className="text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 px-3.5 rounded-lg border border-slate-700/80 transition-all"
                    >
                      View Details
                    </Link>
                    <a
                      href={meeting.meeting_link.startsWith('http') ? meeting.meeting_link : `https://${meeting.meeting_link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-3.5 rounded-lg shadow-md shadow-emerald-600/10 hover:shadow-emerald-500/20 transition-all"
                    >
                      <span>Join Call</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions (Right 1 column) */}
        <div className="glass-panel p-6 space-y-6 self-start">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <List className="h-5 w-5 text-violet-400" />
            <span>Quick Shortcuts</span>
          </h2>
          <div className="flex flex-col space-y-3">
            <Link
              to="/events/new"
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-indigo-600/10 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-400 transition-all font-medium text-sm group"
            >
              <span>Schedule New Event</span>
              <Plus className="h-4 w-4 text-slate-500 group-hover:text-indigo-400" />
            </Link>
            <Link
              to="/events"
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-indigo-600/10 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-400 transition-all font-medium text-sm group"
            >
              <span>Browse All Events</span>
              <Calendar className="h-4 w-4 text-slate-500 group-hover:text-indigo-400" />
            </Link>
          </div>

          <div className="border-t border-slate-800 pt-6 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">AWS Cloud Deployment Tips</h4>
            <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside">
              <li>Deploy backend to an EC2 instance.</li>
              <li>Provision PostgreSQL on RDS.</li>
              <li>Configure credentials in EC2 IAM Role.</li>
              <li>Confirm SNS subscribers' confirmation links.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
