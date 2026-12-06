'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { BookOpen,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Moon,
  Sun,
  Monitor,
  Save,
  Loader2,
 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Separator } from '@/components/ui/Separator';
import { toast } from 'sonner';
import { useThemeStore } from '@/lib/theme-store';

interface UserPreferences {
  theme: string;
  language: string;
  learningMode: string;
  notifications: boolean;
  spacedRepetition: boolean;
  studyReminderTime: string | null;
  dailyGoalMinutes: number;
  autoPlayNext: boolean;
  soundEnabled: boolean;
}

export function SettingsContent() {
  const { data: session, update } = useSession();
  const { theme, toggleTheme, setTheme } = useThemeStore();
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (session?.user) {
      fetchPreferences();
    }
  }, [session]);

  const fetchPreferences = async () => {
    try {
      const res = await fetch('/api/user/preferences');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setPreferences(data.preferences);
        }
      }
    } catch (error) {
      console.error('Failed to fetch preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (section: string, data: Partial<UserPreferences>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/user/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          setPreferences(prev => prev ? { ...prev, ...data } : null);
          toast.success(`${section} đã được cập nhật`);
        } else {
          toast.error(result.error || 'Có lỗi xảy ra');
        }
      }
    } catch (error) {
      console.error('Failed to save preferences:', error);
      toast.error('Có lỗi xảy ra khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme as 'light' | 'dark' | 'system');
    handleSave('Giao diện', { theme: newTheme });
  };

  const handleNotificationToggle = (enabled: boolean) => {
    const newPrefs = { ...preferences!, notifications: enabled };
    setPreferences(newPrefs);
    handleSave('Thông báo', { notifications: enabled });
  };

  const handleSpacedRepetitionToggle = (enabled: boolean) => {
    const newPrefs = { ...preferences!, spacedRepetition: enabled };
    setPreferences(newPrefs);
    handleSave('Spaced Repetition', { spacedRepetition: enabled });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Cài đặt</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4" />
                <div className="space-y-3">
                  <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />
                  <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Cài đặt</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Quản lý tài khoản, giao diện và tùy chọn học tập
          </p>
        </div>
      </div>

      <Tabs defaultValue="account" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="account">Tài khoản</TabsTrigger>
          <TabsTrigger value="appearance">Giao diện</TabsTrigger>
          <TabsTrigger value="learning">Học tập</TabsTrigger>
          <TabsTrigger value="notifications">Thông báo</TabsTrigger>
        </TabsList>

        {/* Account Tab */}
        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" /> Thông tin tài khoản
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-2xl font-bold text-white">
                  {session?.user?.name
                    ? session.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                    : 'U'}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {session?.user?.name || 'Người dùng'}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">{session?.user?.email}</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                    Vai trò: {session?.user?.role === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Họ tên</Label>
                  <Input
                    id="name"
                    defaultValue={session?.user?.name || ''}
                    placeholder="Nhập họ tên"
                    onBlur={(e) => handleSave('Hồ sơ', { name: e.target.value } as any)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    defaultValue={session?.user?.email || ''}
                    disabled
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400">Email không thể thay đổi</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" /> Bảo mật
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600 dark:text-gray-400">
                Đổi mật khẩu và cài đặt xác thực 2 yếu tố sẽ được thêm trong phiên bản tới.
              </p>
              <Button variant="outline" disabled>
                <Loader2 className="w-4 h-4 mr-2" /> Đang phát triển
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Tab */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5" /> Giao diện
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>Chế độ màu</Label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'light', label: 'Sáng', icon: Sun },
                    { value: 'dark', label: 'Tối', icon: Moon },
                    { value: 'system', label: 'Hệ thống', icon: Monitor },
                  ].map(({ value, label, icon: Icon }) => (
                    <Button
                      key={value}
                      variant={theme === value ? 'primary' : 'outline'}
                      className="h-20 flex-col gap-2"
                      onClick={() => handleThemeChange(value)}
                    >
                      <Icon className="w-6 h-6" />
                      <span>{label}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>Ngôn ngữ</Label>
                <Select
                  value={preferences?.language || 'vi'}
                  onValueChange={(v) => handleSave('Ngôn ngữ', { language: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn ngôn ngữ" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vi">Tiếng Việt</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Learning Tab */}
        <TabsContent value="learning" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" /> Tùy chọn học tập
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>Chế độ học tập mặc định</Label>
                <Select
                  value={preferences?.learningMode || 'DEEP'}
                  onValueChange={(v) => handleSave('Chế độ học tập', { learningMode: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn chế độ" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="QUICK">Nhanh (Quick) - Chỉ nội dung chính</SelectItem>
                    <SelectItem value="DEEP">Sâu (Deep) - Chi tiết đầy đủ</SelectItem>
                    <SelectItem value="VISUAL">Trực quan (Visual) - Dựa vào hình ảnh</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>Mục tiêu học tập hàng ngày (phút)</Label>
                <Input
                  type="number"
                  min="5"
                  max="480"
                  defaultValue={preferences?.dailyGoalMinutes || 30}
                  onBlur={(e) => handleSave('Mục tiêu', { dailyGoalMinutes: parseInt(e.target.value) })}
                  className="w-32"
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Spaced Repetition (Ôn tập cách quãng)</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Tự động lên lịch ôn tập dựa trên thuật toán SM-2
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.spacedRepetition ?? true}
                    onCheckedChange={handleSpacedRepetitionToggle}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Tự động chuyển bài tiếp theo</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Tự động chuyển sang bài học/câu hỏi tiếp theo khi hoàn thành
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.autoPlayNext ?? false}
                    onCheckedChange={(v) => handleSave('Tự động chuyển', { autoPlayNext: v })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Âm thanh</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Phát âm thanh khi hoàn thành bài học, đạt achievement, v.v.
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.soundEnabled ?? true}
                    onCheckedChange={(v) => handleSave('Âm thanh', { soundEnabled: v })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" /> Thông báo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Bật thông báo</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Nhận nhắc nhở học tập, ôn tập đến hạn, achievement mới
                    </p>
                  </div>
                  <Switch
                    checked={preferences?.notifications ?? true}
                    onCheckedChange={handleNotificationToggle}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>Thời gian nhắc nhở học tập hàng ngày</Label>
                <Input
                  type="time"
                  defaultValue={preferences?.studyReminderTime || ''}
                  onBlur={(e) => handleSave('Thời gian nhắc', { studyReminderTime: e.target.value || null })}
                  className="w-40"
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Các loại thông báo (sẽ có trong phiên bản tới):
                </p>
                <ul className="list-disc list-inside text-sm text-gray-500 dark:text-gray-400 space-y-1">
                  <li>Nhắc nhở học tập hàng ngày</li>
                  <li>Thẻ ôn tập đến hạn (Spaced Repetition)</li>
                  <li>Achievement mới đạt được</li>
                  <li>Gợi ý nội dung phù hợp</li>
                  <li>Cập nhật hệ thống</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}