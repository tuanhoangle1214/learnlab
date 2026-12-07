'use client';

import { useState } from 'react';
import { Search, Filter, Grid, List, Eye, Box, Zap, Brain, Settings, Play, Pause, RotateCcw, Expand, Minimize } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Progress } from '@/components/ui/Progress';
import { cn, formatDuration } from '@/lib/utils';
import { EpsilonNSimulation } from '@/components/learning/EpsilonNSimulation';

const mockVisualizations = [
  { id: '1', title: 'Định nghĩa ε-N của giới hạn', type: 'animation', subject: 'Giải tích phức', topic: 'Chuỗi số', complexity: 'medium', duration: 120, status: 'ready', description: 'Mô phỏng tương tác minh họa định nghĩa epsilon-N cho giới hạn chuỗi số' },
  { id: '2', title: 'Điều kiện Cauchy-Riemann', type: 'diagram2d', subject: 'Giải tích phức', topic: 'Hàm giải tích', complexity: 'simple', duration: 60, status: 'ready', description: 'Biểu diễn hình học điều kiện Cauchy-Riemann trên mặt phẳng phức' },
  { id: '3', title: 'Tích phân đường trên mặt phẳng phức', type: 'simulation', subject: 'Vật lý lượng tử', topic: 'Tích phân hàm biến phức', complexity: 'complex', duration: 180, status: 'ready', description: 'Mô phỏng tích phân đường với các đường cong tham số khác nhau' },
  { id: '4', title: 'Định lý thặng dư Cauchy', type: 'interactive', subject: 'Vật lý lượng tử', topic: 'Ứng dụng thặng dư', complexity: 'complex', duration: 240, status: 'processing', description: 'Tương tác tính toán thặng dư và áp dụng định lý thặng dư' },
  { id: '5', title: 'Biến đổi Laplace', type: 'chart', subject: 'Giải tích phức', topic: 'Ứng dụng thặng dư', complexity: 'medium', duration: 90, status: 'ready', description: 'Biểu đồ trực quan hóa biến đổi Laplace và ngược' },
  { id: '6', title: 'Hàm Gamma và hàm Beta', type: 'parameter-graph', subject: 'Giải tích phức', topic: 'Hàm đặc biệt', complexity: 'medium', duration: 120, status: 'ready', description: 'Đồ thị tham số cho hàm Gamma và Beta' },
];

const typeConfig = {
  animation: { icon: '🎬', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30', label: 'Hoạt ảnh' },
  diagram2d: { icon: '📐', color: 'text-green-600 bg-green-100 dark:bg-green-900/30', label: 'Sơ đồ 2D' },
  diagram3d: { icon: '🎲', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30', label: 'Sơ đồ 3D' },
  simulation: { icon: '⚙️', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30', label: 'Mô phỏng' },
  interactive: { icon: '🎮', color: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30', label: 'Tương tác' },
  chart: { icon: '📊', color: 'text-cyan-600 bg-cyan-100 dark:bg-cyan-900/30', label: 'Biểu đồ' },
  'parameter-graph': { icon: '📈', color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30', label: 'Đồ thị tham số' },
  'virtual-experiment': { icon: '🔬', color: 'text-red-600 bg-red-100 dark:bg-red-900/30', label: 'Thí nghiệm ảo' },
  'vector-field': { icon: '🧭', color: 'text-teal-600 bg-teal-100 dark:bg-teal-900/30', label: 'Trường vectơ' },
};

export default function VisualLearningPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedViz, setSelectedViz] = useState<typeof mockVisualizations[0] | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);
  const [playerProgress, setPlayerProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const filteredViz = mockVisualizations.filter((viz) => {
    const matchesSearch = viz.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      viz.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      viz.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || viz.type === typeFilter;
    const matchesSubject = subjectFilter === 'all' || viz.subject === subjectFilter;
    return matchesSearch && matchesType && matchesSubject;
  });

  const handlePlay = (viz: typeof mockVisualizations[0]) => {
    if (viz.status === 'ready') {
      setSelectedViz(viz);
      setShowPlayer(true);
      setPlayerProgress(0);
      setIsPlaying(true);
      // Simulate progress
      const interval = setInterval(() => {
        setPlayerProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsPlaying(false);
            return 100;
          }
          return prev + 100 / (viz.duration / 100);
        });
      }, 100);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Visual Learning</h1>
          <p className="text-gray-600 dark:text-gray-400">Trực quan hóa kiến thức qua mô phỏng, hoạt ảnh và biểu đồ tương tác</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Tùy chỉnh
          </Button>
          <Button>
            <Zap className="w-4 h-4 mr-2" />
            Tạo mới
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎬" label="Tổng số" value={mockVisualizations.length} color="blue" />
        <StatCard icon="✅" label="Sẵn sàng" value={mockVisualizations.filter(v => v.status === 'ready').length} color="green" />
        <StatCard icon="⏳" label="Đang xử lý" value={mockVisualizations.filter(v => v.status === 'processing').length} color="orange" />
        <StatCard icon="⏱️" label="Tổng thời lượng" value={formatDuration(mockVisualizations.reduce((a, b) => a + b.duration, 0))} color="purple" />
      </div>

      {/* Filters */}
      <Card variant="outlined" padding="md">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              placeholder="Tìm kiếm trực quan hóa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'all', label: 'Tất cả loại' },
                ...Object.entries(typeConfig).map(([key, val]) => ({ value: key, label: val.label })),
              ]}
              className="w-40"
            />
            <Select
              value={subjectFilter}
              onChange={setSubjectFilter}
              options={[
                { value: 'all', label: 'Tất cả môn học' },
                { value: 'Giải tích phức', label: 'Giải tích phức' },
                { value: 'Vật lý lượng tử', label: 'Vật lý lượng tử' },
              ]}
              className="w-48"
            />
            <div className="flex items-center gap-2 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn('p-2 rounded-lg transition-colors', viewMode === 'grid' ? 'bg-gray-100 dark:bg-gray-800' : '')}
                aria-label="Chế độ lưới"
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn('p-2 rounded-lg transition-colors', viewMode === 'list' ? 'bg-gray-100 dark:bg-gray-800' : '')}
                aria-label="Chế độ danh sách"
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Visualizations */}
      <Card variant="outlined" padding="none">
        {filteredViz.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="Không tìm thấy trực quan hóa"
            description={searchQuery || typeFilter !== 'all' || subjectFilter !== 'all'
              ? 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm'
              : 'Chưa có trực quan hóa nào. Hãy tạo mới từ tài liệu của bạn.'}
            action={
              <Button variant="primary">Tạo trực quan hóa mới</Button>
            }
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {filteredViz.map((viz) => (
              <VisualizationCard
                key={viz.id}
                viz={viz}
                onPlay={() => handlePlay(viz)}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">Trực quan hóa</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:table-cell">Môn học</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:table-cell">Chủ đề</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden lg:table-cell">Loại</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden lg:table-cell">Độ phức tạp</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">Thời lượng</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">Trạng thái</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredViz.map((viz) => (
                  <VisualizationRow key={viz.id} viz={viz} onPlay={() => handlePlay(viz)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Player Modal */}
      <Modal
        isOpen={showPlayer}
        onClose={() => { setShowPlayer(false); setSelectedViz(null); setIsPlaying(false); setPlayerProgress(0); }}
        title={selectedViz?.title || 'Trình phát'}
        size="full"
        showClose={true}
      >
        {selectedViz && (
          <VisualizationPlayer
            viz={selectedViz}
            progress={playerProgress}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying(!isPlaying)}
            onClose={() => { setShowPlayer(false); setSelectedViz(null); setIsPlaying(false); setPlayerProgress(0); }}
            onReset={() => setPlayerProgress(0)}
          />
        )}
      </Modal>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: number | string; color: string }) {
  const colorClasses = {
    blue: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
    green: 'text-green-600 bg-green-100 dark:bg-green-900/30',
    orange: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30',
    purple: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
  };

  return (
    <Card variant="elevated" padding="md" className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
        <div className={cn('p-3 rounded-xl', colorClasses[color as keyof typeof colorClasses] || colorClasses.blue)}>
          <span className="text-2xl">{icon}</span>
        </div>
      </div>
    </Card>
  );
}

function VisualizationCard({ viz, onPlay }: { viz: typeof mockVisualizations[0]; onPlay: () => void }) {
  const config = typeConfig[viz.type as keyof typeof typeConfig] || typeConfig.animation;

  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-video relative bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center">
        <span className="text-6xl opacity-50">{config.icon}</span>
        {viz.status === 'processing' && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent" />
          </div>
        )}
        <div className="absolute top-2 left-2">
          <Badge variant="outline" size="sm" className={config.color}>{config.label}</Badge>
        </div>
        <div className="absolute top-2 right-2">
          <Badge variant="outline" size="sm" className={viz.status === 'ready' ? 'success' : 'warning'}>{viz.status === 'ready' ? 'Sẵn sàng' : 'Đang xử lý'}</Badge>
        </div>
        <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button onClick={onPlay} disabled={viz.status !== 'ready'} fullWidth size="lg">
            {viz.status === 'ready' ? 'Mở' : 'Đang xử lý...'}
          </Button>
        </div>
      </div>
      <div className="p-4 space-y-3">
        <h4 className="font-medium text-gray-900 dark:text-white line-clamp-1">{viz.title}</h4>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <Badge variant="outline" size="sm">{viz.subject}</Badge>
          <span>•</span>
          <span>{viz.topic}</span>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{viz.description}</p>
        <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <span className={cn('w-2 h-2 rounded-full', viz.complexity === 'simple' ? 'bg-green-500' : viz.complexity === 'medium' ? 'bg-yellow-500' : 'bg-red-500')} />
              {viz.complexity}
            </span>
            <span>⏱️ {formatDuration(viz.duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisualizationRow({ viz, onPlay }: { viz: typeof mockVisualizations[0]; onPlay: () => void }) {
  const config = typeConfig[viz.type as keyof typeof typeConfig] || typeConfig.animation;

  return (
    <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center text-xl', config.color)}>
            {config.icon}
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{viz.title}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{viz.description}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <Badge variant="outline" size="sm">{viz.subject}</Badge>
      </td>
      <td className="px-4 py-3 hidden md:table-cell text-gray-600 dark:text-gray-400">{viz.topic}</td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <Badge variant="outline" size="sm" className={config.color}>{config.label}</Badge>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <Badge variant="outline" size="sm" className={viz.complexity === 'simple' ? 'success' : viz.complexity === 'medium' ? 'warning' : 'danger'}>
          {viz.complexity}
        </Badge>
      </td>
      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{formatDuration(viz.duration)}</td>
      <td className="px-4 py-3">
        <Badge variant={viz.status === 'ready' ? 'success' : 'warning'} size="sm">
          {viz.status === 'ready' ? 'Sẵn sàng' : 'Đang xử lý'}
        </Badge>
      </td>
      <td className="px-4 py-3 text-right">
        <Button variant={viz.status === 'ready' ? 'primary' : 'outline'} size="sm" onClick={onPlay} disabled={viz.status !== 'ready'}>
          {viz.status === 'ready' ? 'Mở' : 'Chờ'}
        </Button>
      </td>
    </tr>
  );
}

function VisualizationPlayer({ viz, progress, isPlaying, onTogglePlay, onClose, onReset }: {
  viz: typeof mockVisualizations[0];
  progress: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onClose: () => void;
  onReset: () => void;
}) {
  const config = typeConfig[viz.type as keyof typeof typeConfig] || typeConfig.animation;
  const isEpsilonN = viz.title === 'Định nghĩa ε-N của giới hạn';

  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col bg-white dark:bg-gray-900">
      {/* Player Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur flex-shrink-0">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0', config.color)}>
            {config.icon}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-white truncate">{viz.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{viz.subject} • {viz.topic} • {config.label}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <Progress value={progress} size="sm" showLabel variant="primary" className="w-48" />
          {isEpsilonN ? (
            <>
              <Button variant="ghost" size="icon" onClick={onReset} aria-label="Khởi động lại">
                <RotateCcw className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
                <Minimize className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="icon" onClick={onTogglePlay}>
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={onReset}>
                <RotateCcw className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <Minimize className="w-5 h-5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Player Content */}
      <div className="flex-1 overflow-hidden bg-gray-900 relative min-h-0">
        {isEpsilonN ? (
          <EpsilonNSimulation width={800} height={400} />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center text-white p-8">
              <div className={cn('w-32 h-32 mx-auto mb-6 rounded-2xl flex items-center justify-center text-6xl', config.color)}>
                {config.icon}
              </div>
              <h4 className="text-2xl font-bold mb-4">{viz.title}</h4>
              <p className="text-gray-400 max-w-xl mx-auto mb-8">{viz.description}</p>
              <div className="space-y-3 max-w-md mx-auto text-left">
                <div className="p-4 rounded-xl bg-gray-800/50 border border-gray-700">
                  <p className="font-medium text-white mb-2">Điều khiển mô phỏng:</p>
                  <ul className="space-y-1 text-gray-300 text-sm">
                    <li>• Kéo thả để xoay/mở rộng (3D)</li>
                    <li>• Thanh trượt điều chỉnh tham số</li>
                    <li>• Nút Play/Pause cho hoạt ảnh</li>
                    <li>• Click vào điểm để xem chi tiết</li>
                  </ul>
                </div>
                <Progress value={progress} size="lg" variant="primary" showLabel />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls - only for non-epsilonN visualizations */}
      {!isEpsilonN && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur flex-shrink-0">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <Badge variant="outline" size="sm" className={config.color}>{config.label}</Badge>
              <Badge variant="outline" size="sm" className={viz.complexity === 'simple' ? 'success' : viz.complexity === 'medium' ? 'warning' : 'danger'}>
                {viz.complexity}
              </Badge>
              <span className="text-sm text-gray-500 dark:text-gray-400">⏱️ {formatDuration(viz.duration)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Expand className="w-4 h-4 mr-1" />
                Toàn màn hình
              </Button>
              <Button variant="primary" size="sm" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ icon, title, description, action }: { icon: string; title: string; description: string; action: React.ReactNode }) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">{description}</p>
      {action}
    </div>
  );
}

function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn('px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none', className)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}