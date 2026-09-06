import React from 'react';
import { Bell, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

export const Updates: React.FC = () => {
  // Mock notification data - in real app would come from backend
  const notifications = [
    {
      id: '1',
      type: 'upvote',
      message: 'Your issue "Large pothole near Anna Nagar bus stop" received 3 new upvotes',
      timestamp: '2 hours ago',
      read: false,
    },
    {
      id: '2',
      type: 'status',
      message: 'Issue #12345 has been acknowledged by Greater Chennai Corporation',
      timestamp: '5 hours ago',
      read: false,
    },
    {
      id: '3',
      type: 'resolved',
      message: 'Your reported issue "Broken street light" has been marked as resolved',
      timestamp: '1 day ago',
      read: true,
    },
    {
      id: '4',
      type: 'quota',
      message: 'You have 7 issue posts remaining for this year',
      timestamp: '2 days ago',
      read: true,
    },
  ];

  const getIcon = (type: string) => {
    switch (type) {
      case 'upvote':
        return <Bell className="w-5 h-5 text-blue-500" />;
      case 'status':
        return <Clock className="w-5 h-5 text-orange-500" />;
      case 'resolved':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'quota':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center space-x-2">
          <Bell className="w-6 h-6 text-[#5D866C]" />
          <span>Updates & Notifications</span>
        </h1>
        <p className="text-sm text-[#6B6B65] mt-1">
          Stay informed about your civic issue reports and community activity
        </p>
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={`p-4 rounded-xl border transition-all ${
              notification.read
                ? 'bg-white border-[#E6D8C3]'
                : 'bg-[#5D866C]/5 border-[#5D866C]/30 shadow-sm'
            }`}
          >
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 mt-0.5">{getIcon(notification.type)}</div>

              <div className="flex-1">
                <p className="text-sm font-medium text-[#2D2D2D]">
                  {notification.message}
                </p>
                <p className="text-xs text-[#9B9B95] mt-1">{notification.timestamp}</p>
              </div>

              {!notification.read && (
                <div className="w-2 h-2 bg-[#5D866C] rounded-full flex-shrink-0 mt-2"></div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Empty State (shown when no notifications) */}
      {notifications.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E6D8C3] p-12 text-center">
          <Bell className="w-16 h-16 text-[#E6D8C3] mx-auto mb-4" />
          <h3 className="text-lg font-bold text-[#2D2D2D] mb-2">
            No New Updates
          </h3>
          <p className="text-sm text-[#6B6B65]">
            You're all caught up! Check back later for new notifications.
          </p>
        </div>
      )}
    </div>
  );
};
