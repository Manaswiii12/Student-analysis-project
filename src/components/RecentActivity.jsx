import { Clock, User, BookOpen, TrendingUp } from 'lucide-react';
import { useData } from '../context/DataContext';

const formatRelativeTime = (input) => {
  if (!input) return '';
  const date = new Date(input);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};

const RecentActivity = () => {
  const { analytics } = useData();
  const activities = analytics?.recentActivity || [];

  const getActivityMessage = (activity) => {
    switch (activity.type) {
      case 'mark_added':
        return `Scored ${activity.score}% in ${activity.subject}`;
      case 'attendance_updated':
        return `Marked ${activity.status?.toLowerCase()} for ${activity.subject}`;
      case 'performance_alert':
        return activity.message || 'Performance alert';
      default:
        return activity.message || 'Activity recorded';
    }
  };

  const getIconAndColor = (activity) => {
    switch (activity.type) {
      case 'mark_added':
        return { Icon: BookOpen, color: 'text-green-600 bg-green-100' };
      case 'attendance_updated':
        return { Icon: User, color: 'text-blue-600 bg-blue-100' };
      case 'performance_alert':
        return { Icon: TrendingUp, color: 'text-orange-600 bg-orange-100' };
      default:
        return { Icon: Clock, color: 'text-purple-600 bg-purple-100' };
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        <Clock className="h-5 w-5 text-gray-400" />
      </div>

      {activities.length === 0 ? (
        <p className="text-sm text-gray-500">No recent activity found.</p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => {
            const { Icon, color } = getIconAndColor(activity);
            const timestamp = formatRelativeTime(activity.created_at);
            return (
              <div key={`${activity.type}-${activity.id}`} className="flex items-start space-x-3">
                <div className={`flex-shrink-0 p-2 rounded-full ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">
                    {activity.student_name || activity.student || 'Unknown Student'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {getActivityMessage(activity)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {timestamp}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-gray-200">
        <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
          View all activity →
        </button>
      </div>
    </div>
  );
};

export default RecentActivity;
