'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Send, Mic, Paperclip, BookOpen, Zap, Lightbulb, Target, RotateCcw, Copy, CheckCircle, FileText, Brain, Sparkles } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { useTutorStore } from '@/lib/store';
import { cn, formatRelativeTime } from '@/lib/utils';
import { MarkdownRenderer } from '@/components/learning/MarkdownRenderer';
import { FormulaRenderer } from '@/components/learning/FormulaRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  references?: Array<{ documentId: string; page?: number; section?: string; quote: string }>;
  isStreaming?: boolean;
}

const mockSuggestions = [
  'Giải thích định nghĩa ε-N của giới hạn',
  'Chứng minh tiêu chuẩn Cauchy',
  'Ví dụ về hàm holomorphic',
  'Ứng dụng định lý thặng dư tính tích phân',
  'So sánh chuỗi Taylor và chuỗi Fourier',
  'Giải thích ý nghĩa hình học của Cauchy-Riemann',
];

const mockQuickActions = [
  { id: 'explain', label: 'Giải thích khái niệm', icon: Lightbulb, color: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30' },
  { id: 'example', label: 'Cho ví dụ minh họa', icon: Sparkles, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
  { id: 'step-by-step', label: 'Giải bài tập từng bước', icon: Target, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { id: 'check', label: 'Kiểm tra hiểu bài', icon: CheckCircle, color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
  { id: 'prereq', label: 'Kiến thức tiên quyết', icon: BookOpen, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { id: 'visualize', label: 'Gợi ý trực quan hóa', icon: Brain, color: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30' },
];

const initialMessages: Message[] = [
  {
    id: '1',
    role: 'assistant',
    content: 'Chào bạn! Tôi là AI Tutor của LearnLab. Tôi có thể giúp bạn:\n- Giải thích các khái niệm từ tài liệu\n- Phân tích công thức và chứng minh\n- Giải bài tập từng bước\n- Kiểm tra mức độ hiểu bài\n- Gợi ý kiến thức cần ôn tập\n\nBạn muốn hỏi về chủ đề nào hôm nay?',
    timestamp: new Date(Date.now() - 3600000),
    references: [{ documentId: '1', page: 12, section: '2.1', quote: 'Định nghĩa ε-N...' }],
  },
];

export function TutorContent() {
  const searchParams = useSearchParams();
  const docId = searchParams.get('doc');
  const { currentSession, setCurrentSession, sessions, addMessage, setTyping } = useTutorStore();

  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.cancel();
      }
    };
  }, []);

  // Use refs to access latest messages without stale closure
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const handleSend = useCallback(async () => {
    // Use refs to get current values without depending on them in deps
    const currentInput = inputValue;
    const currentAttachedFiles = attachedFiles;
    const currentDocId = docId;

    if (!currentInput.trim() && currentAttachedFiles.length === 0) return;

    // Create user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: currentInput,
      timestamp: new Date(),
    };

    // Add user message immediately using functional update
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setAttachedFiles([]);
    setShowSuggestions(false);
    setIsTyping(true);

    // Create placeholder for streaming assistant message
    const assistantMessageId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };
    setMessages(prev => [...prev, assistantMessage]);
    setStreamingMessageId(assistantMessageId);

    // Prepare message history for API (use ref to avoid stale closure)
    const messageHistory = [...messagesRef.current, userMessage].map(m => ({ role: m.role, content: m.content }));

    try {
      // Call streaming API
      const response = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messageHistory,
          documentIds: currentDocId ? [currentDocId] : undefined,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      eventSourceRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = '';
      let references: Message['references'] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'references') {
              references = data.references;
            } else if (data.type === 'delta') {
              // Use functional update to avoid stale state
              setMessages(prev => prev.map(m =>
                m.id === assistantMessageId ? { ...m, content: m.content + data.content } : m
              ));
            } else if (data.type === 'done') {
              setMessages(prev => prev.map(m =>
                m.id === assistantMessageId ? { ...m, isStreaming: false, references } : m
              ));
              setIsTyping(false);
              setStreamingMessageId(null);
            }
          } catch (e) {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    } catch (error) {
      console.error('Tutor API error:', error);
      // Only update the assistant message, not user messages
      setMessages(prev => prev.map(m =>
        m.id === assistantMessageId
          ? { ...m, content: 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.', isStreaming: false }
          : m
      ));
      setIsTyping(false);
      setStreamingMessageId(null);
    }
  }, [inputValue, attachedFiles, docId]); // Only depend on values that trigger send

  const handleQuickAction = (action: string) => {
    const prompts: Record<string, string> = {
      explain: 'Giải thích khái niệm này chi tiết',
      example: 'Cho ví dụ minh họa cụ thể',
      'step-by-step': 'Giải bài tập từng bước',
      check: 'Cho tôi một câu hỏi kiểm tra hiểu bài',
      prereq: 'Kiến thức tiên quyết cần có là gì?',
      visualize: 'Gợi ý cách trực quan hóa khái niệm này',
    };
    setInputValue(prompts[action] || '');
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputValue(suggestion);
    handleSend();
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Sidebar - Chat History & Context */}
      <aside className="w-80 lg:w-96 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden lg:flex">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">Phiên hội thoại</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sessions.length === 0 && initialMessages.filter(m => m.role === 'user').map((msg, i) => (
            <div key={i} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{msg.content}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatRelativeTime(msg.timestamp)}</p>
            </div>
          ))}
          {sessions.map((session) => (
            <div key={session.id} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{session.messages[0]?.content || 'Phiên mới'}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatRelativeTime(session.createdAt)}</p>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Button variant="outline" fullWidth onClick={() => { setMessages(initialMessages); setShowSuggestions(true); }}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Phiên mới
          </Button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">AI Tutor</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isTyping ? 'Đang suy nghĩ...' : 'Sẵn sàng hỗ trợ'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Tabs defaultValue="general" onChange={() => {}} variant="pills">
              <TabsList>
                <TabsTrigger value="general" className="px-3 py-1.5 text-sm"><BookOpen className="w-4 h-4 mr-1" />Tài liệu</TabsTrigger>
                <TabsTrigger value="web" className="px-3 py-1.5 text-sm"><Sparkles className="w-4 h-4 mr-1" />Mở rộng</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {showSuggestions && messages.length <= 1 && (
            <div className="animate-fade-in">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Gợi ý bắt đầu:</p>
              <div className="flex flex-wrap gap-2">
                {mockSuggestions.map((suggestion, i) => (
                  <Button key={i} variant="outline" size="sm" onClick={() => handleSuggestionClick(suggestion)} className="text-left">
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              index={index}
              onCopy={handleCopy}
            />
          ))}

          {isTyping && (
            <div className="flex items-start gap-3 animate-pulse">
              <Avatar name="AI Tutor" size="sm" />
              <div className="flex-1 max-w-2xl">
                <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl p-4">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2 mb-3">
            {mockQuickActions.map((action) => (
              <Button
                key={action.id}
                variant="ghost"
                size="sm"
                onClick={() => handleQuickAction(action.id)}
                className="gap-1"
              >
                <action.icon className="w-3 h-3" />
                {action.label}
              </Button>
            ))}
          </div>

          {/* Attachments */}
          {attachedFiles.length > 0 && (
            <div className="flex items-center gap-2 mb-2">
              {attachedFiles.map((file, i) => (
                <Badge key={i} variant="outline" size="sm" className="gap-1">
                  <FileText className="w-3 h-3" />
                  {file}
                  <button onClick={() => setAttachedFiles(prev => prev.filter((_, idx) => idx !== i))} className="ml-1">×</button>
                </Badge>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="flex items-end gap-3">
            <Button variant="ghost" size="icon" onClick={() => {}} className="text-gray-400 hover:text-gray-600">
              <Paperclip className="w-5 h-5" />
            </Button>
            <div className="flex-1 relative">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Hỏi tôi bất cứ điều gì về tài liệu..."
                className="w-full min-h-[44px] max-h-48 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-primary-500"
                rows={1}
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={!inputValue.trim() && attachedFiles.length === 0 || isTyping}
              size="lg"
              className="h-11"
            >
              <Send className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => {}} className="text-gray-400 hover:text-gray-600">
              <Mic className="w-5 h-5" />
            </Button>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
            AI có thể sai. Hãy kiểm tra thông tin quan trọng trong tài liệu gốc.
          </p>
        </div>
      </main>
    </div>
  );
}

function MessageBubble({ message, index, onCopy }: { message: Message; index: number; onCopy: (content: string) => void }) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex gap-3 animate-slide-up', isUser && 'flex-row-reverse')}>
      {!isUser && <Avatar name="AI Tutor" size="sm" />}
      <div className={cn('flex-1 max-w-3xl', isUser ? 'text-right' : '')}>
        <div className={cn(
          'inline-block px-4 py-3 rounded-2xl',
          isUser
            ? 'bg-primary-600 text-white rounded-tr-none'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-tl-none'
        )}>
          <MarkdownRenderer content={message.content} />
          {message.references && message.references.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/20 dark:border-gray-700">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">📖 Nguồn tham khảo:</p>
              <div className="space-y-1">
                {message.references.map((ref: NonNullable<Message['references']>[0], i: number) => (
                  <div key={i} className="text-xs text-gray-600 dark:text-gray-400 bg-white/50 dark:bg-gray-700/50 p-2 rounded-lg">
                    Trang {ref.page}, {ref.section}: "{ref.quote.substring(0, 80)}..."
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 mt-1" style={{ marginLeft: isUser ? 'auto' : '0' }}>
          <span className="text-xs text-gray-500 dark:text-gray-400">{formatRelativeTime(message.timestamp)}</span>
          {!isUser && (
            <Button variant="ghost" size="icon" className="h-6 w-6 p-0" onClick={() => onCopy(message.content)}>
              <Copy className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      {isUser && <Avatar name="Bạn" size="sm" />}
    </div>
  );
}