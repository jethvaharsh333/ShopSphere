import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/features/auth/auth.hooks';
import { Link } from 'react-router-dom';
import api from '@/lib/axios';
import type { Notification } from '@/features/admin/types';

const CustomerNotifications = () => {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get<Notification[]>(`/notifications?userId=${user.userId}&_sort=createdAt&_order=desc`);
      setNotifications(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadNotifications(); }, [user]);

  const markAsRead = async (id: string) => {
    await api.patch(`/notifications/${id}`, { isRead: true });
    setNotifications((prev) => prev.map((n) => n.notificationId === id ? { ...n, isRead: true } : n));
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(unread.map((n) => api.patch(`/notifications/${n.notificationId}`, { isRead: true })));
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <Bell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to view notifications</h1>
        <Button asChild><Link to="/login">Sign In</Link></Button>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="container py-8 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          {unreadCount > 0 && <p className="text-sm text-muted-foreground">{unreadCount} unread</p>}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <Check className="mr-1 h-4 w-4" /> Mark All Read
          </Button>
        )}
      </div>
      {notifications.length === 0 ? (
        <p className="text-center text-muted-foreground py-16">No notifications yet.</p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.notificationId}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${!n.isRead ? 'bg-primary/5 border-primary/20' : ''}`}
              onClick={() => !n.isRead && markAsRead(n.notificationId)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{n.title}</span>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">{n.type}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-2">{new Date(n.createdAt).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerNotifications;
