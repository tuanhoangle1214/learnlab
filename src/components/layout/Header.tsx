'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Search, Bell, Menu, Sun, Moon, Settings, User, LogOut, ChevronDown } from 'lucide-react';
import { useUIStore, useAuthStore, useNotificationStore } from '@/lib/store';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useState } from 'react';

export function Header() {
  const pathname = usePathname();
  const { theme, setTheme, sidebarOpen, setSidebarOpen, mobileMenuOpen, setMobileMenuOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const { notifications, unreadCount, markAsRead } = useNotificationStore();

  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileMenuItems: DropdownItem[] = [
    { label: 'Hồ sơ cá nhân', value: 'profile', icon: <User className="w-4 h-4" /> },
    { label: 'Cài đặt', value: 'settings', icon: <Settings className="w-4 h-4" /> },
    { divider: true },
    { label: 'Đăng xuất', value: 'logout', icon: <LogOut className="w-4 h-4" />, danger: true },
  ];

  const handleProfileSelect = (value: string) => {
    switch (value) {
      case 'settings':
        // Navigate to settings
        break;
      case 'logout':
        logout();
        break;
    }
  };

  const getPageTitle = () => {
    const paths = pathname.split('/').filter(Boolean);
    if (paths.length === 0 || (paths[0] === 'dashboard' && paths.length === 1)) return 'Dashboard';
    const titles: Record<string, string> = {
      documents: 'Tài liệu của tôi',
      learning: 'Không gian học tập',
      visual: 'Visual Learning',
      map: 'Knowledge Map',
      practice: 'Practice Lab',
      tutor: 'AI Tutor',
      progress: 'Tiến độ học tập',
      settings: 'Cài đặt',
    };
    return titles[paths[1]] || 'Dashboard';
  };

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-30 h-16 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700',
        'transition-all duration-300',
        sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
      )}
      role="banner"
    >
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        {/* Left Side */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Desktop Sidebar Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:flex"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Thu gọn sidebar' : 'Mở rộng sidebar'}
          >
            {sidebarOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            )}
          </Button>

          {/* Search */}
          <div className={cn('relative hidden md:block', showSearch && 'w-72')}>
            <label htmlFor="global-search" className="sr-only">Tìm kiếm toàn cục</label>
            <Input
              id="global-search"
              type="search"
              placeholder="Tìm kiếm tài liệu, khái niệm, bài học..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowSearch(true)}
              onBlur={() => setTimeout(() => setShowSearch(false), 200)}
              leftIcon={<Search className="w-4 h-4 text-gray-400" />}
              className="bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700"
            />
            {showSearch && searchQuery && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-20">
                <p className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">Kết quả tìm kiếm cho "{searchQuery}"</p>
              </div>
            )}
          </div>

          {/* Page Title */}
          <div className="hidden lg:block">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{getPageTitle()}</h1>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowNotifications(true)}
            aria-label="Thông báo"
            className="relative text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-danger-500 text-white text-xs font-medium flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>

          {/* User Menu */}
          <Dropdown
            trigger={
              <Button variant="ghost" size="icon" className="p-1" aria-label="Menu người dùng">
                <Avatar src={user?.avatar} name={user?.name} size="sm" status="online" />
              </Button>
            }
            items={profileMenuItems}
            onSelect={handleProfileSelect}
            align="right"
          />
        </div>
      </div>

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
    </header>
  );
}