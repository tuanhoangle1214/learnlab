'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Filter, Layers, Minimize, Maximize, Target, BookOpen, Zap, Eye, RefreshCw, ChevronLeft, ChevronRight, Brain } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Dropdown } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Progress } from '@/components/ui/Progress';
import { cn, formatDuration } from '@/lib/utils';
import ReactFlow, { Background, Controls, MiniMap, Node, addEdge, NodeTypes, useNodesState, useEdgesState, OnNodesChange, OnEdgesChange, OnConnect, MarkerType, Position, ConnectionLineComponent, ConnectionLineType, type Connection, type NodeProps, type ReactFlowInstance } from 'reactflow';
import 'reactflow/dist/style.css';

const initialNodes = [
  { id: '1', type: 'knowledge', position: { x: 400, y: 50 }, data: { label: 'Giải tích phức', type: 'subject', description: 'Cơ sở toán học cho vật lý lượng tử', color: 'bg-purple-500' } },
  { id: '2', type: 'knowledge', position: { x: 200, y: 200 }, data: { label: 'Chuỗi và Thặng dư', type: 'chapter', description: 'Chuỗi số, giới hạn, thặng dư Cauchy', color: 'bg-blue-500' } },
  { id: '3', type: 'knowledge', position: { x: 400, y: 200 }, data: { label: 'Hàm giải tích', type: 'chapter', description: 'Hàm holomorphic, Cauchy-Riemann', color: 'bg-blue-500' } },
  { id: '4', type: 'knowledge', position: { x: 600, y: 200 }, data: { label: 'Tích phân biến phức', type: 'chapter', description: 'Tích phân đường, định lý Cauchy', color: 'bg-blue-500' } },
  { id: '5', type: 'knowledge', position: { x: 800, y: 200 }, data: { label: 'Ứng dụng thặng dư', type: 'chapter', description: 'Tính tích phân thực', color: 'bg-blue-500' } },
  { id: '6', type: 'knowledge', position: { x: 100, y: 350 }, data: { label: 'Định nghĩa ε-N', type: 'concept', description: 'Giới hạn chuỗi số', color: 'bg-green-500' } },
  { id: '7', type: 'knowledge', position: { x: 200, y: 350 }, data: { label: 'Tiêu chuẩn Cauchy', type: 'theorem', description: 'Điều kiện cần đủ hội tụ', color: 'bg-green-500' } },
  { id: '8', type: 'knowledge', position: { x: 300, y: 350 }, data: { label: 'Định lý kẹp', type: 'theorem', description: 'Giới hạn qua bất đẳng thức', color: 'bg-green-500' } },
  { id: '9', type: 'knowledge', position: { x: 400, y: 350 }, data: { label: 'Cauchy-Riemann', type: 'formula', description: '∂u/∂x = ∂v/∂y, ∂u/∂y = -∂v/∂x', color: 'bg-green-500' } },
  { id: '10', type: 'knowledge', position: { x: 500, y: 350 }, data: { label: 'Định lý Cauchy', type: 'theorem', description: '∮f(z)dz = 0 cho f holomorphic', color: 'bg-green-500' } },
  { id: '11', type: 'knowledge', position: { x: 600, y: 350 }, data: { label: 'Công thức tích phân', type: 'formula', description: 'f(a) = 1/2πi ∮ f(z)/(z-a) dz', color: 'bg-green-500' } },
  { id: '12', type: 'knowledge', position: { x: 700, y: 350 }, data: { label: 'Thặng dư', type: 'concept', description: 'Hệ số a_{-1} trong chuỗi Laurent', color: 'bg-green-500' } },
  { id: '13', type: 'knowledge', position: { x: 800, y: 350 }, data: { label: 'Định lý thặng dư', type: 'theorem', description: '∮f(z)dz = 2πi Σ Res', color: 'bg-green-500' } },
  { id: '14', type: 'knowledge', position: { x: 900, y: 350 }, data: { label: 'Tích phân thực', type: 'application', description: '∫_{-∞}^{∞} f(x)dx qua thặng dư', color: 'bg-green-500' } },
];

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2', type: 'smoothstep', label: 'chứa', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e1-3', source: '1', target: '3', type: 'smoothstep', label: 'chứa', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e1-4', source: '1', target: '4', type: 'smoothstep', label: 'chứa', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e1-5', source: '1', target: '5', type: 'smoothstep', label: 'chứa', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e2-6', source: '2', target: '6', type: 'smoothstep', label: 'khái niệm', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e2-7', source: '2', target: '7', type: 'smoothstep', label: 'định lý', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e2-8', source: '2', target: '8', type: 'smoothstep', label: 'định lý', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e3-9', source: '3', target: '9', type: 'smoothstep', label: 'công thức', data: { type: 'derivation' }, style: { stroke: '#3b82f6', strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
  { id: 'e4-10', source: '4', target: '10', type: 'smoothstep', label: 'định lý', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e4-11', source: '4', target: '11', type: 'smoothstep', label: 'công thức', data: { type: 'derivation' }, style: { stroke: '#3b82f6', strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
  { id: 'e4-12', source: '4', target: '12', type: 'smoothstep', label: 'khái niệm', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e5-13', source: '5', target: '13', type: 'smoothstep', label: 'định lý', data: { type: 'prerequisite' }, style: { stroke: '#ef4444', strokeWidth: 2.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#ef4444' } },
  { id: 'e5-14', source: '5', target: '14', type: 'smoothstep', label: 'ứng dụng', data: { type: 'derivation' }, style: { stroke: '#3b82f6', strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
  { id: 'e9-12', source: '9', target: '12', type: 'smoothstep', label: 'liên quan', data: { type: 'related' }, style: { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '5,5' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b' } },
  { id: 'e10-11', source: '10', target: '11', type: 'smoothstep', label: 'dẫn tới', data: { type: 'derivation' }, style: { stroke: '#3b82f6', strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
  { id: 'e12-13', source: '12', target: '13', type: 'smoothstep', label: 'dẫn tới', data: { type: 'derivation' }, style: { stroke: '#3b82f6', strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' } },
];

const nodeTypes: NodeTypes = {
  knowledge: KnowledgeNode,
};

function KnowledgeNode({ data, selected, ...rest }: NodeProps<{ label: string; type: string; description: string; color: string }>) {
  const isSubject = data.type === 'subject';
  const isChapter = data.type === 'chapter';
  const isConcept = ['concept', 'formula', 'theorem'].includes(data.type);
  const isApplication = data.type === 'application';

  const size = isSubject ? 140 : isChapter ? 130 : 120;
  const fontSize = isSubject ? 'lg' : isChapter ? 'base' : 'sm';

  return (
    <div
      className={cn(
        'relative',
        selected && 'ring-2 ring-primary-500'
      )}
    >
      <div
        className={cn(
          'rounded-xl p-3 text-center text-white shadow-lg transition-all duration-200',
          'hover:shadow-xl hover:scale-[1.02]',
          'border-2 border-white dark:border-gray-900',
          data.color,
          'flex flex-col items-center justify-center',
          'min-w-[120px] max-w-[150px]'
        )}
        style={{ width: size, height: isSubject ? 90 : 70 }}
      >
        <p className={cn('font-medium truncate', `text-${fontSize}`)}>{data.label}</p>
        <p className="text-xs opacity-80 mt-1 line-clamp-1">{data.type}</p>
      </div>
      {selected && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-xs whitespace-nowrap shadow-lg z-10">
          {data.description}
        </div>
      )}
    </div>
  );
}

export default function KnowledgeMapPage() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [onConnect] = useState(() => (params: Connection) => setEdges((eds) => addEdge(params, eds)));
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [layout, setLayout] = useState<'hierarchical' | 'force' | 'radial'>('hierarchical');
  const handleLayoutChange = (value: string) => setLayout(value as 'hierarchical' | 'force' | 'radial');
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showNodeDetail, setShowNodeDetail] = useState<Node | null>(null);
  const reactFlowWrapper = useRef<ReactFlowInstance | null>(null);
  const reactFlowRef = reactFlowWrapper as unknown as React.RefObject<HTMLDivElement>;

  const filteredNodes = nodes.filter((node) => {
    const matchesSearch = node.data.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.data.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || node.data.type === filterType;
    return matchesSearch && matchesType;
  });

  const nodeCounts = {
    subject: nodes.filter(n => n.data.type === 'subject').length,
    chapter: nodes.filter(n => n.data.type === 'chapter').length,
    concept: nodes.filter(n => ['concept', 'formula', 'theorem'].includes(n.data.type)).length,
    application: nodes.filter(n => n.data.type === 'application').length,
  };

  const handleNodeClick = (event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
    setShowNodeDetail(node);
  };

  const fitView = () => {
    reactFlowWrapper.current?.getViewport();
    reactFlowWrapper.current?.fitView({ padding: 0.1 });
  };

  const zoomIn = () => reactFlowWrapper.current?.zoomIn();
  const zoomOut = () => reactFlowWrapper.current?.zoomOut();

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 border-b border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Knowledge Map</h1>
          <div className="flex items-center gap-2 border-l border-gray-200 dark:border-gray-700 pl-4">
            {Object.entries(nodeCounts).map(([type, count]) => (
              <Badge key={type} variant="outline" size="sm" className={type === 'subject' ? 'text-purple-600 border-purple-300' : type === 'chapter' ? 'text-blue-600 border-blue-300' : type === 'concept' ? 'text-green-600 border-green-300' : 'text-orange-600 border-orange-300'}>
                {type}: {count}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              placeholder="Tìm khái niệm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm w-64"
            />
          </div>
          <Select
            value={filterType}
            onChange={setFilterType}
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'subject', label: 'Môn học' },
              { value: 'chapter', label: 'Chương' },
              { value: 'concept', label: 'Khái niệm' },
              { value: 'formula', label: 'Công thức' },
              { value: 'theorem', label: 'Định lý' },
              { value: 'application', label: 'Ứng dụng' },
            ]}
            className="w-36"
          />
          <Tabs value={layout} onChange={handleLayoutChange} variant="pills" defaultValue="hierarchical">
            <TabsList>
              <TabsTrigger value="hierarchical"><Layers className="w-4 h-4" /></TabsTrigger>
              <TabsTrigger value="force"><Target className="w-4 h-4" /></TabsTrigger>
              <TabsTrigger value="radial"><Eye className="w-4 h-4" /></TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-1 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
            <Button variant="ghost" size="icon" onClick={zoomIn}><Maximize className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon" onClick={zoomOut}><Minimize className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon" onClick={fitView}><RefreshCw className="w-4 h-4" /></Button>
          </div>
        </div>
      </div>

      {/* Main Flow */}
      <div className="flex-1 relative overflow-hidden">
        <ReactFlow
          ref={reactFlowRef}
          nodes={filteredNodes}
          edges={edges.filter(e => filteredNodes.some(n => n.id === e.source) && filteredNodes.some(n => n.id === e.target))}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={handleNodeClick}
          nodeTypes={nodeTypes}
          fitView={true}
          attributionPosition="bottom-left"
        >
          <Background gap={16} size={1} color="#e2e8f0" />
          {showControls && <Controls />}
          {showMiniMap && (
            <MiniMap
              nodeColor={(node) => node.data.color?.replace('bg-', '') || '#64748b'}
              maskColor="rgba(255,255,255,0.8)"
            />
          )}
        </ReactFlow>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur rounded-xl p-3 border border-gray-200 dark:border-gray-700 shadow-lg">
          <div className="flex flex-col gap-2">
            <LegendItem color="bg-purple-500" label="Môn học" />
            <LegendItem color="bg-blue-500" label="Chương" />
            <LegendItem color="bg-green-500" label="Khái niệm/Định lý/Công thức" />
            <LegendItem color="bg-orange-500" label="Ứng dụng" />
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-red-500" /><span>Tiên quyết</span></div>
              <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-yellow-500 border-t border-yellow-500" style={{borderTopStyle: 'dashed'}} /><span>Liên quan</span></div>
              <div className="flex items-center gap-2"><div className="w-4 h-0.5 bg-blue-500" /><span>Dẫn xuất</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Node Detail Modal */}
      {showNodeDetail && (
        <Modal
          isOpen={true}
          onClose={() => setShowNodeDetail(null)}
          title={showNodeDetail.data.label}
          size="sm"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-white', showNodeDetail.data.color)}>
                {showNodeDetail.data.type === 'subject' && <BookOpen className="w-6 h-6" />}
                {showNodeDetail.data.type === 'chapter' && <Layers className="w-6 h-6" />}
                {showNodeDetail.data.type === 'concept' && <Zap className="w-6 h-6" />}
                {showNodeDetail.data.type === 'formula' && <Eye className="w-6 h-6" />}
                {showNodeDetail.data.type === 'theorem' && <Target className="w-6 h-6" />}
                {showNodeDetail.data.type === 'application' && <Brain className="w-6 h-6" />}
              </div>
              <div>
                <Badge variant="outline" size="sm" className={showNodeDetail.data.type === 'subject' ? 'text-purple-600' : showNodeDetail.data.type === 'chapter' ? 'text-blue-600' : showNodeDetail.data.type === 'application' ? 'text-orange-600' : 'text-green-600'}>
                  {showNodeDetail.data.type}
                </Badge>
              </div>
            </div>
            <p className="text-gray-600 dark:text-gray-400">{showNodeDetail.data.description}</p>
            <div className="flex gap-2">
              <a href={`/dashboard/learning?node=${showNodeDetail.id}`}>
                <Button variant="outline" size="sm">Học chi tiết</Button>
              </a>
              <a href={`/dashboard/visual?concept=${showNodeDetail.id}`}>
                <Button variant="primary" size="sm">Trực quan hóa</Button>
              </a>
              <a href={`/dashboard/practice?topic=${showNodeDetail.id}`}>
                <Button variant="outline" size="sm">Luyện tập</Button>
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
      <div className={cn('w-6 h-6 rounded-lg', color)} />
      <span>{label}</span>
    </div>
  );
}

function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn('px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none', className)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}