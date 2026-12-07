'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { FolderOpen, Search, Filter, Upload, Eye, Download, MoreVertical, Trash2, RefreshCw, FileText, BarChart3, Brain, Database, Zap, AlertCircle, RotateCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Progress } from '@/components/ui/Progress';
import { useDocumentStore, useSubjectStore } from '@/lib/store';
import type { Document } from '@/types';
import { cn, formatFileSize, formatRelativeTime, getDifficultyColor, getStatusColor } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { toast } from 'sonner';
import { Select } from '@/components/ui/Dropdown';

interface MenuItem {
  label?: string;
  value?: string;
  icon?: React.ReactNode;
  divider?: boolean;
  disabled?: boolean;
  danger?: boolean;
}

interface DisplayDocument {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  pages: number;
  size: number;
  status: string;
  progress: number;
  lastOpened: string;
  uploadedAt: string;
  analysis: { summary: string; topics: number; keyFormulas: number } | null;
}

const statusLabels: Record<string, string> = {
  uploaded: 'Đã tải lên',
  processing: 'Đang xử lý',
  processed: 'Đã xử lý',
  failed: 'Lỗi',
  archived: 'Đã lưu trữ',
};

export default function DocumentsPage() {
  const { documents, currentDocument, setDocuments, addDocument, updateDocument, removeDocument, setCurrentDocument, setUploadProgress, isProcessing, isLoading, fetchDocuments } = useDocumentStore();
  const { subjects, fetchSubjects, isLoading: subjectsLoading } = useSubjectStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingFile, setUploadingFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgressState] = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<DisplayDocument | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [docToDelete, setDocToDelete] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch data on mount
  useEffect(() => {
    const loadData = async () => {
      setError(null);
      try {
        await Promise.all([
          fetchDocuments(),
          fetchSubjects(),
        ]);
      } catch (err) {
        console.error('Failed to load documents:', err);
        setError('Không thể tải danh sách tài liệu. Vui lòng thử lại.');
      }
    };
    loadData();
  }, [fetchDocuments, fetchSubjects]);

  // Retry handler
  const handleRetry = () => {
    setError(null);
    fetchDocuments();
    fetchSubjects();
  };

  function transformDoc(doc: Document): DisplayDocument {
    const subjectName = subjects.find(s => s.id === doc.subjectId)?.name || 'Chưa phân loại';
    return {
      id: doc.id,
      title: doc.title,
      subject: subjectName,
      subjectId: doc.subjectId || '',
      pages: doc.pageCount || 0,
      size: Number(doc.fileSize),
      status: doc.status.toLowerCase(),
      progress: 0,
      lastOpened: doc.updatedAt ? formatRelativeTime(new Date(doc.updatedAt)) : 'Chưa mở',
      uploadedAt: doc.createdAt.toISOString().split('T')[0],
      analysis: null,
    };
  }

  const filteredDocs = documents
    .map(transformDoc)
    .filter((doc) => {
      const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.subject.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
      const matchesSubject = subjectFilter === 'all' || doc.subjectId === subjectFilter;
      return matchesSearch && matchesStatus && matchesSubject;
    });

  const handleUpload = async (file: File) => {
    if (!file) return;
    setUploadingFile(file);
    setShowUploadModal(true);
    setUploadProgressState(0);

    // Simulate upload
    const interval = setInterval(() => {
      setUploadProgressState(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 10;
      });
    }, 300);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      setUploadProgressState(100);

      const newDoc: Document = {
        id: Date.now().toString(),
        subjectId: '0',
        userId: '1',
        title: file.name.replace('.pdf', ''),
        originalName: file.name,
        filePath: '',
        fileSize: file.size,
        mimeType: file.type,
        pageCount: 0,
        status: 'uploaded',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      addDocument(newDoc);
      setShowUploadModal(false);
      setUploadingFile(null);
      setUploadProgressState(0);
      toast.success('Tải lên thành công!');
    } catch (error) {
      setUploadProgressState(0);
      toast.error('Tải lên thất bại');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = '';
  };

  const handleDelete = (id: string) => {
    setDocToDelete(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (docToDelete) {
      removeDocument(docToDelete);
      setShowDeleteConfirm(false);
      setDocToDelete(null);
      toast.success('Đã xóa tài liệu');
    }
  };

  const documentMenuItems: MenuItem[] = [
    { label: 'Mở tài liệu', value: 'open', icon: <Eye className="w-4 h-4" /> },
    { label: 'Học tập', value: 'learn', icon: <Brain className="w-4 h-4" /> },
    { label: 'Trực quan hóa', value: 'visualize', icon: <BarChart3 className="w-4 h-4" /> },
    { divider: true },
    { label: 'Tải xuống', value: 'download', icon: <Download className="w-4 h-4" /> },
    { label: 'Xử lý lại', value: 'reprocess', icon: <RefreshCw className="w-4 h-4" /> },
    { divider: true },
    { label: 'Xóa', value: 'delete', icon: <Trash2 className="w-4 h-4" />, danger: true },
  ];

  const handleDocAction = (value: string, doc: DisplayDocument) => {
    switch (value) {
      case 'open':
        // Find the original document to pass to setCurrentDocument
        const originalDoc = documents.find(d => d.id === doc.id);
        if (originalDoc) setCurrentDocument(originalDoc);
        break;
      case 'learn':
        // Navigate to learning with this doc
        break;
      case 'visualize':
        // Navigate to visual with this doc
        break;
      case 'delete':
        handleDelete(doc.id);
        break;
    }
  };

  const handleSeedVectorStore = async () => {
    try {
      const response = await fetch('/api/documents/seed', { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.error || 'Failed to seed');
      }
    } catch (error) {
      toast.error('Error seeding vector store');
    }
  };

  // Show loading state while fetching
  if (isLoading || subjectsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tài liệu của tôi</h1>
            <p className="text-gray-600 dark:text-gray-400">Quản lý và tổ chức tài liệu học tập</p>
          </div>
        </div>
        <Card variant="outlined" padding="none">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-200 dark:bg-gray-700" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tài liệu của tôi</h1>
            <p className="text-gray-600 dark:text-gray-400">Quản lý và tổ chức tài liệu học tập</p>
          </div>
        </div>
        <Card variant="outlined" padding="lg" className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Không thể tải tài liệu</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <Button variant="primary" onClick={handleRetry}>
            <RotateCw className="w-4 h-4 mr-2" />
            Thử lại
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tài liệu của tôi</h1>
          <p className="text-gray-600 dark:text-gray-400">Quản lý và tổ chức tài liệu học tập</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Link href="/dashboard/documents/new">
            <Button variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Tải lên tài liệu
            </Button>
          </Link>
          <Button onClick={() => { setUploadingFile(null); handleFileSelect({ target: { files: [] } } as any); }}>
            <Upload className="w-4 h-4 mr-2" />
            Kéo thả file
          </Button>
          <Button variant="outline" onClick={handleSeedVectorStore}>
            <Database className="w-4 h-4 mr-2" />
            Nạp dữ liệu PDF (RAG)
          </Button>
        </div>
      </div>

      {/* Search & Filters */}
      <Card variant="outlined" padding="md">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Tìm kiếm tài liệu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'Tất cả trạng thái' },
                { value: 'processed', label: 'Đã xử lý' },
                { value: 'processing', label: 'Đang xử lý' },
                { value: 'uploaded', label: 'Đã tải lên' },
                { value: 'failed', label: 'Lỗi' },
              ]}
              className="w-40"
            />
            <Select
              value={subjectFilter}
              onChange={setSubjectFilter}
              options={[
                { value: 'all', label: 'Tất cả môn học' },
                ...subjects.map(s => ({ value: s.id, label: s.name })),
              ]}
              className="w-48"
            />
            <div className="flex items-center gap-2 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn('p-2 rounded-lg transition-colors', viewMode === 'grid' ? 'bg-gray-100 dark:bg-gray-800' : '')}
                aria-label="Chế độ lưới"
              >
                <div className="w-5 h-5 grid grid-cols-2 gap-1">
                  <div className="bg-gray-300 dark:bg-gray-600 rounded" />
                  <div className="bg-gray-300 dark:bg-gray-600 rounded" />
                  <div className="bg-gray-300 dark:bg-gray-600 rounded" />
                  <div className="bg-gray-300 dark:bg-gray-600 rounded" />
                </div>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn('p-2 rounded-lg transition-colors', viewMode === 'list' ? 'bg-gray-100 dark:bg-gray-800' : '')}
                aria-label="Chế độ danh sách"
              >
                <div className="w-5 h-5 flex flex-col gap-1">
                  <div className="h-1 bg-gray-300 dark:bg-gray-600 rounded w-full" />
                  <div className="h-1 bg-gray-300 dark:bg-gray-600 rounded w-full" />
                  <div className="h-1 bg-gray-300 dark:bg-gray-600 rounded w-full" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Documents Grid/List */}
      <Card variant="outlined" padding="none">
        {filteredDocs.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="Không tìm thấy tài liệu"
            description={searchQuery || statusFilter !== 'all' || subjectFilter !== 'all'
              ? 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm'
              : 'Hãy tải lên tài liệu đầu tiên để bắt đầu'}
            action={
              <Link href="/dashboard/documents/new">
                <Button variant="primary">Tải lên tài liệu</Button>
              </Link>
            }
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
            {filteredDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                onMenuAction={(action) => handleDocAction(action, doc)}
                menuItems={documentMenuItems}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">Tài liệu</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:table-cell">Môn học</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden lg:table-cell">Trang</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden lg:table-cell">Kích thước</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">Trạng thái</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden md:table-cell">Tiến độ</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 hidden lg:table-cell">Mở lần cuối</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-500 dark:text-gray-400">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.map((doc) => (
                  <DocumentRow
                    key={doc.id}
                    doc={doc}
                    onMenuAction={(action) => handleDocAction(action, doc)}
                    menuItems={documentMenuItems}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => { setShowUploadModal(false); setUploadingFile(null); setUploadProgressState(0); }}
        title="Đang tải lên tài liệu"
        size="md"
      >
        {uploadingFile && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
              <FileText className="w-12 h-12 text-primary-600" />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white truncate">{uploadingFile.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{formatFileSize(uploadingFile.size)}</p>
              </div>
            </div>
            <Progress value={uploadProgress} showLabel size="lg" variant="primary" />
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
              {uploadProgress < 100 ? 'Đang tải lên...' : 'Đang xử lý tài liệu...'}
            </p>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => { setShowDeleteConfirm(false); setDocToDelete(null); }}
        onConfirm={confirmDelete}
        title="Xóa tài liệu"
        message={`Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        variant="danger"
      />
    </div>
  );
}

function DocumentCard({ doc, onMenuAction, menuItems }: {
  doc: DisplayDocument;
  onMenuAction: (action: string) => void;
  menuItems: MenuItem[];
}) {
  const dropdownItems = menuItems as any;
  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-video bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900/30 dark:to-secondary-900/30 relative flex items-center justify-center">
        <FileText className="w-16 h-16 text-primary-300 dark:text-primary-700" />
        {doc.status === 'processing' && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent" />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Dropdown
            trigger={<Button variant="ghost" size="icon" className="bg-white/80 dark:bg-gray-800/80"><MoreVertical className="w-4 h-4" /></Button>}
            items={dropdownItems}
            onSelect={onMenuAction}
            align="right"
          />
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-medium text-gray-900 dark:text-white truncate flex-1">{doc.title}</h4>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <Badge variant="outline" size="sm">{doc.subject}</Badge>
          <span>•</span>
          <span>{doc.pages} trang</span>
          <span>•</span>
          <span>{formatFileSize(doc.size)}</span>
        </div>
        <div className="flex items-center justify-between">
          <Badge variant={doc.status === 'processed' ? 'success' : doc.status === 'processing' ? 'primary' : 'outline'} size="sm" className={getStatusColor(doc.status)}>
            {statusLabels[doc.status]}
          </Badge>
        </div>
        {doc.status === 'processed' && doc.progress > 0 && (
          <Progress value={doc.progress} size="sm" showLabel variant="primary" />
        )}
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>Mở: {doc.lastOpened}</span>
          <Button variant="ghost" size="sm" onClick={() => onMenuAction('learn')}>
            Học tập
            <Brain className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function DocumentRow({ doc, onMenuAction, menuItems }: {
  doc: DisplayDocument;
  onMenuAction: (action: string) => void;
  menuItems: MenuItem[];
}) {
  const dropdownItems = menuItems as any;
  return (
    <tr className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary-400" />
          <div>
            <p className="font-medium text-gray-900 dark:text-white">{doc.title}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{doc.pages} trang • {formatFileSize(doc.size)}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <Badge variant="outline" size="sm">{doc.subject}</Badge>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell text-gray-600 dark:text-gray-400">{doc.pages}</td>
      <td className="px-4 py-3 hidden lg:table-cell text-gray-600 dark:text-gray-400">{formatFileSize(doc.size)}</td>
      <td className="px-4 py-3">
        <Badge variant={doc.status === 'processed' ? 'success' : doc.status === 'processing' ? 'primary' : 'outline'} size="sm" className={getStatusColor(doc.status)}>
          {statusLabels[doc.status]}
        </Badge>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        {doc.status === 'processed' && doc.progress > 0 ? (
          <Progress value={doc.progress} size="sm" showLabel variant="primary" className="w-32" />
        ) : (
          <span className="text-gray-400 dark:text-gray-500">—</span>
        )}
      </td>
      <td className="px-4 py-3 hidden lg:table-cell text-gray-500 dark:text-gray-400">{doc.lastOpened}</td>
      <td className="px-4 py-3 text-right">
        <Dropdown
          trigger={<Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>}
          items={dropdownItems}
          onSelect={(action) => onMenuAction(action)}
          align="right"
        />
      </td>
    </tr>
  );
}

function EmptyState({ icon: Icon, title, description, action }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="text-center py-16">
      <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <Icon className="w-10 h-10 text-gray-400" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">{description}</p>
      {action}
    </div>
  );
}