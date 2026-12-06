'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { BookOpen, Eye, GitBranch, Zap, Shield, Users, Loader2, Github, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/hooks/use-toast';

export function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  const registered = searchParams.get('registered') === 'true';

  const { toast } = useToast();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await signIn('credentials', {
          email,
          password,
          redirect: false,
          callbackUrl,
        });

        if (result?.error) {
          toast({
            title: 'Đăng nhập thất bại',
            description: result.error,
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Đăng nhập thành công',
            description: 'Chào mừng bạn quay lại LearnLab!',
          });
          router.push(callbackUrl);
          router.refresh();
        }
      } else {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name }),
        });

        const data = await res.json();

        if (!res.ok) {
          toast({
            title: 'Đăng ký thất bại',
            description: data.message || 'Đã có lỗi xảy ra',
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Đăng ký thành công',
            description: 'Tài khoản đã được tạo. Đang chuyển hướng...',
          });
          const result = await signIn('credentials', {
            email,
            password,
            redirect: false,
            callbackUrl,
          });
          if (!result?.error) {
            router.push(callbackUrl);
            router.refresh();
          }
        }
      }
    } catch (error) {
      toast({
        title: 'Lỗi',
        description: 'Đã có lỗi không mong muốn xảy ra',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithubLogin = () => {
    signIn('github', { callbackUrl });
  };

  if (registered) {
    toast({
      title: 'Đăng ký thành công!',
      description: 'Vui lòng đăng nhập để tiếp tục.',
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900 dark:text-white">LearnLab</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {isLogin ? 'Chào mừng trở lại' : 'Tạo tài khoản mới'}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {isLogin
              ? 'Đăng nhập để tiếp tục hành trình học tập'
              : 'Tham gia LearnLab để học tập thông minh hơn'}
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="p-3 rounded-xl bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-center">
            <GitBranch className="w-6 h-6 mx-auto mb-1 text-primary-600 dark:text-primary-400" />
            <p className="text-xs text-gray-600 dark:text-gray-400">Knowledge Map</p>
          </div>
          <div className="p-3 rounded-xl bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-center">
            <Zap className="w-6 h-6 mx-auto mb-1 text-primary-600 dark:text-primary-400" />
            <p className="text-xs text-gray-600 dark:text-gray-400">Spaced Repetition</p>
          </div>
          <div className="p-3 rounded-xl bg-white/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-center">
            <Shield className="w-6 h-6 mx-auto mb-1 text-primary-600 dark:text-primary-400" />
            <p className="text-xs text-gray-600 dark:text-gray-400">AI Tutor</p>
          </div>
        </div>

        {/* Form Card */}
        <Card variant="elevated" padding="lg">
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Họ và tên
                </label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  required={!isLogin}
                  disabled={isLoading}
                  autoComplete="name"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                disabled={isLoading}
                autoComplete="email"
                leftIcon={<Mail className="w-4 h-4 text-gray-400" />}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Mật khẩu
              </label>
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                disabled={isLoading}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                leftIcon={<Shield className="w-4 h-4 text-gray-400" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </div>

            {!isLogin && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Mật khẩu phải có ít nhất 8 ký tự
              </p>
            )}

            <Button type="submit" fullWidth size="lg" disabled={isLoading} className="group">
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Đang xử lý...
                </>
              ) : isLogin ? (
                'Đăng nhập'
              ) : (
                'Tạo tài khoản'
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200 dark:border-gray-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">Hoặc</span>
            </div>
          </div>

          {/* Social Login */}
          <div className="space-y-3">
            <Button variant="outline" fullWidth onClick={handleGithubLogin} disabled={isLoading}>
              <Github className="w-5 h-5 mr-2" />
              Tiếp tục với GitHub
            </Button>
            <Button variant="outline" fullWidth disabled={isLoading}>
              <Mail className="w-5 h-5 mr-2" />
              Tiếp tục với Email
            </Button>
          </div>

          {/* Switch Mode */}
          <p className="text-center text-sm text-gray-600 dark:text-gray-400 mt-6">
            {isLogin ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'} {' '}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setEmail(''); setPassword(''); setName(''); }}
              className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300"
            >
              {isLogin ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </Card>

        {/* Trust Indicators */}
        <div className="mt-8 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Được tin dùng bởi học sinh và sinh viên</p>
          <div className="flex items-center justify-center gap-6 text-gray-400 dark:text-gray-500">
            <Users className="w-5 h-5" />
            <span className="text-xs font-medium">10K+ Users</span>
            <BookOpen className="w-5 h-5" />
            <span className="text-xs font-medium">500+ Lessons</span>
            <Zap className="w-5 h-5" />
            <span className="text-xs font-medium">95% Retention</span>
          </div>
        </div>
      </div>
    </div>
  );
}