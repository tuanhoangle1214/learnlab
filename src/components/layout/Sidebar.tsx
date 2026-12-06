'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  FolderOpen,
  BookOpen,
  Eye,
  GitBranch,
  FlaskConical,
  Bot,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Home,
  Plus,
  User,
  Bell,
  Moon,
  Sun,
  Menu,
  X,
  ChevronDown,
  Monitor,
} from 'lucide-react';
import { useUIStore } from '@/lib/store';
import { Avatar, AvatarGroup } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore, useNotificationStore } from '@/lib/store';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Tài liệu của tôi', href: '/dashboard/documents', icon: FolderOpen },
  { name: 'Không gian học tập', href: '/dashboard/learning', icon: BookOpen },
  { name: 'Visual Learning', href: '/dashboard/visual', icon: Eye },
  { name: 'Knowledge Map', href: '/dashboard/map', icon: GitBranch },
  { name: 'Practice Lab', href: '/dashboard/practice', icon: FlaskConical },
  { name: 'AI Tutor', href: '/dashboard/tutor', icon: Bot },
  { name: 'Tiến độ học tập', href: '/dashboard/progress', icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen, theme, setTheme, mobileMenuOpen, setMobileMenuOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount, markAsRead } = useNotificationStore();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const profileMenuItems: DropdownItem[] = [
    { label: 'Hồ sơ cá nhân', value: 'profile', icon: <User className="w-4 h-4" /> },
    { label: 'Cài đặt', value: 'settings', icon: <Settings className="w-4 h-4" /> },
    { divider: true },
    { label: 'Đăng xuất', value: 'logout', icon: <X className="w-4 h-4" />, danger: true },
  ];

  const handleProfileSelect = (value: string) => {
    switch (value) {
      case 'profile':
        // Navigate to profile
        break;
      case 'settings':
        setShowSettings(true);
        break;
      case 'logout':
        logout();
        break;
    }
  };

  const notificationItems: DropdownItem[] = notifications.slice(0, 5).map((n) => ({
    label: n.title,
    value: n.id,
    icon: <Bell className="w-4 h-4" />,
  }));

  if (notifications.length > 5) {
    notificationItems.push({ divider: true });
    notificationItems.push({ label: 'Xem tất cả', value: 'all' });
  }

  const handleNotificationSelect = (value: string) => {
    if (value !== 'all') {
      markAsRead(value);
    }
    // Navigate to notifications page
  };

  const SidebarContent = () => (
    <div className={cn('flex flex-col h-full', sidebarOpen ? 'w-64' : 'w-20')}>
      {/* Logo */}
      <div className={cn('flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700', !sidebarOpen && 'justify-center')}>
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && (
            <span className="text-xl font-bold text-gray-900 dark:text-white">LearnLab</span>
          )}
        </Link>
        {sidebarOpen && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(false)}
            aria-label="Thu gọn sidebar"
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 overflow-y-auto" aria-label="Main navigation">
        <ul className="space-y-1" role="list">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200',
                    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white',
                    !sidebarOpen && 'justify-center'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={sidebarOpen ? undefined : item.name}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  {sidebarOpen && <span className="font-medium">{item.name}</span>}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Quick Actions */}
        {sidebarOpen && (
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="px-3 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
              Thao tác nhanh
            </p>
            <div className="space-y-2 px-2">
              <Button variant="outline" fullWidth className="justify-start gap-3" onClick={() => {}}>
                <Plus className="w-4 h-4" />
                <span>Thêm tài liệu</span>
              </Button>
              <Button variant="ghost" fullWidth className="justify-start gap-3" onClick={() => {}}>
                <Home className="w-4 h-4" />
                <span>Tạo môn học mới</span>
              </Button>
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Section */}
      <div className={cn('p-4 border-t border-gray-200 dark:border-gray-700', !sidebarOpen && 'px-2')}>
        <div className="flex items-center gap-3">
          <Avatar
            src={user?.avatar}
            name={user?.name}
            size="md"
            status="online"
          />
          {sidebarOpen && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {user?.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {user?.email}
              </p>
            </div>
          )}
        </div>

        {sidebarOpen && (
          <div className="mt-3 flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => setShowNotifications(true)}
              className="justify-start gap-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Bell className="w-4 h-4" />
              <span>Thông báo</span>
              {unreadCount > 0 && (
                <Badge variant="danger" size="sm">{unreadCount}</Badge>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              aria-label={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowProfileMenu(true)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              aria-label="Menu người dùng"
            >
              <ChevronDown className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700',
          'transition-all duration-300 ease-in-out',
          'flex flex-col',
          mobileMenuOpen ? 'w-64' : 'w-64',
          !sidebarOpen && !mobileMenuOpen && 'lg:w-20'
        )}
        aria-label="Sidebar"
      >
        <SidebarContent />
      </aside>

      {/* Mobile Toggle Button */}
      <button
        className="lg:hidden fixed bottom-6 right-6 z-50 p-3 rounded-full bg-primary-600 text-white shadow-lg"
        onClick={() => setMobileMenuOpen(true)}
        aria-label="Mở menu"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Profile Dropdown */}
      <Dropdown
        trigger={
          <Button variant="ghost" size="icon" aria-label="Menu người dùng">
            <Avatar src={user?.avatar} name={user?.name} size="sm" />
          </Button>
        }
        items={profileMenuItems}
        onSelect={handleProfileSelect}
        align="right"
      />

      {/* Notifications Modal */}
      <Modal
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        title="Thông báo"
        size="lg"
      >
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Chưa có thông báo nào</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'p-4 rounded-xl border transition-colors',
                    n.read
                      ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                      : 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800'
                  )}
                  onClick={() => !n.read && markAsRead(n.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                      <Bell className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">{n.title}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{n.message}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {new Date(n.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    {!n.read && (
                      <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-2" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Settings Modal */}
      <Modal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title="Cài đặt"
        size="md"
      >
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-4">Giao diện</h3>
            <div className="flex gap-4">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={cn(
                    'flex-1 p-4 rounded-xl border-2 transition-all',
                    theme === t
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  )}
                >
                  <div className="text-center">
                    {t === 'light' && <Sun className="w-8 h-8 mx-auto mb-2 text-yellow-500" />}
                    {t === 'dark' && <Moon className="w-8 h-8 mx-auto mb-2 text-blue-500" />}
                    {t === 'system' && <Monitor className="w-8 h-8 mx-auto mb-2 text-gray-500" />}
                    <p className="text-sm font-medium capitalize">{t}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button variant="danger" fullWidth onClick={logout}>
              Đăng xuất
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}