import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { vectorStore, generateMockEmbedding } from '@/lib/vector-store';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || 'gemini-dev-key-placeholder' });

interface GenerateVisualizationRequest {
  documentId: string;
  conceptId?: string;
  type: 'MINDMAP' | 'FLOWCHART' | 'CHART' | 'DIAGRAM_2D' | 'DIAGRAM_3D' | 'SIMULATION' | 'ANIMATION' | 'VIRTUAL_EXPERIMENT' | 'PARAMETER_GRAPH' | 'MOLECULAR_MODEL' | 'CIRCUIT_DIAGRAM' | 'VECTOR_FIELD' | 'PHASE_PORTRAIT';
  title: string;
  description?: string;
  config?: Record<string, any>;
  complexity?: 'simple' | 'medium' | 'complex';
}

const VISUALIZATION_PROMPTS: Record<string, string> = {
  DIAGRAM_2D: `Tạo cấu hình cho trực quan hóa 2D (D3.js/Canvas).

YÊU CẦU:
1. Trả về JSON config cho component React
2. Type: DIAGRAM_2D
3. Bao gồm: axes, scales, data points, lines, annotations, interactions
4. Hỗ trợ zoom, pan, hover tooltip
5. Responsive, dark mode compatible

SCHEMA:
{
  "component": "ComplexPlaneVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "width": "number",
    "height": "number",
    "axes": { "show": "boolean", "xRange": "[min,max]", "yRange": "[min,max]", "labels": "{x:string,y:string}" },
    "grid": { "show": "boolean", "color": "string" },
    "unitCircle": { "show": "boolean" },
    "points": [{ "x": "number", "y": "number", "label": "string", "color": "string", "radius": "number", "modulus": "number", "argument": "number" }],
    "vectors": [{ "from": "{x,y}", "to": "{x,y}", "color": "string", "label": "string" }],
    "regions": [{ "type": "circle|rect|sector", "params": {}, "fill": "string", "opacity": "number" }],
    "annotations": [{ "x": "number", "y": "number", "text": "string", "latex": "boolean" }],
    "interactions": { "zoom": "boolean", "pan": "boolean", "hover": "boolean", "click": "boolean" }
  },
  "data": {},
  "estimatedTime": "number (seconds)",
  "complexity": "simple|medium|complex"
}`,

  DIAGRAM_3D: `Tạo cấu hình cho trực quan hóa 3D (Three.js/React Three Fiber).

SCHEMA:
{
  "component": "ComplexFunction3DVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "camera": { "position": "[x,y,z]", "fov": "number" },
    "scene": { "background": "string", "grid": "boolean" },
    "functions": [{ "expression": "string", "domain": "{u:[min,max],v:[min,max]}", "color": "string", "wireframe": "boolean" }],
    "criticalPoints": [{ "position": "[x,y,z]", "type": "pole|zero|branch", "label": "string" }],
    "lighting": { "ambient": "number", "directional": "[{direction, intensity}]" },
    "controls": { "orbit": "boolean", "zoom": "boolean" }
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "complex"
}`,

  VECTOR_FIELD: `Tạo cấu hình cho trường vector (D3.js/Canvas).

SCHEMA:
{
  "component": "VectorFieldVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "domain": { "x": "[min,max]", "y": "[min,max]" },
    "field": { "expression": "string", "components": "{x:string,y:string}" },
    "arrows": { "density": "number", "scale": "number", "color": "string" },
    "streamlines": { "show": "boolean", "count": "number", "color": "string" },
    "potential": { "show": "boolean", "expression": "string" },
    "singularities": [{ "x": "number", "y": "number", "type": "source|sink|saddle|vortex" }]
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "medium"
}`,

  PHASE_PORTRAIT: `Tạo cấu hình cho phase portrait của hệ vi phân (D3.js).

SCHEMA:
{
  "component": "PhasePortraitVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "system": { "dx": "string", "dy": "string" },
    "domain": { "x": "[min,max]", "y": "[min,max]" },
    "equilibria": [{ "x": "number", "y": "number", "type": "stable|unstable|saddle|center|spiral", "eigenvalues": "[complex]" }],
    "trajectories": { "count": "number", "duration": "number", "colorBy": "time|velocity" },
    "nullclines": { "show": "boolean", "xColor": "string", "yColor": "string" },
    "vectorField": { "show": "boolean", "density": "number" }
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "complex"
}`,

  PARAMETER_GRAPH: `Tạo cấu hình cho đồ thị tham số (D3.js/Recharts).

SCHEMA:
{
  "component": "ParameterGraphVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "xAxis": { "key": "string", "label": "string", "type": "linear|log|category", "domain": "[min,max]" },
    "yAxis": { "key": "string", "label": "string", "type": "linear|log", "domain": "[min,max]" },
    "series": [{ "key": "string", "label": "string", "color": "string", "data": "[{x,y}]", "lineType": "solid|dashed|dotted" }],
    "parameters": [{ "name": "string", "min": "number", "max": "number", "step": "number", "default": "number", "label": "string" }],
    "annotations": [{ "x": "number", "y": "number", "text": "string", "type": "point|line|region" }],
    "legend": { "show": "boolean", "position": "top|bottom|left|right" }
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "simple"
}`,

  SIMULATION: `Tạo cấu hình cho mô phỏng vật lý (Matter.js/Canvas).

SCHEMA:
{
  "component": "PhysicsSimulationVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "engine": { "gravity": "[x,y]", "timestep": "number", "iterations": "number" },
    "bodies": [{ "type": "circle|rectangle|polygon", "position": "[x,y]", "velocity": "[x,y]", "mass": "number", "restitution": "number", "friction": "number", "color": "string", "label": "string" }],
    "constraints": [{ "type": "distance|revolute|prismatic", "bodyA": "number", "bodyB": "number", "params": {} }],
    "forces": [{ "type": "gravity|spring|drag|custom", "params": {} }],
    "graphs": [{ "title": "string", "xKey": "string", "yKey": "string", "color": "string" }],
    "controls": { "play": "boolean", "reset": "boolean", "step": "boolean", "speed": "number" }
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "complex"
}`,

  ANIMATION: `Tạo cấu hình cho animation toán học (Framer Motion/Canvas).

SCHEMA:
{
  "component": "MathAnimationVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "duration": "number",
    "loop": "boolean",
    "keyframes": [{ "time": "number (0-1)", "transforms": "{translate,rotate,scale}", "style": "{opacity,color,strokeWidth}" }],
    "elements": [{ "id": "string", "type": "circle|line|path|text|formula", "initial": {}, "animations": "[{property, from, to, easing}]" }],
    "syncWith": "scroll|time|parameter",
    "formulaDisplay": { "show": "boolean", "latex": "string", "position": "[x,y]" }
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "medium"
}`,

  VIRTUAL_EXPERIMENT: `Tạo cấu hình cho thực nghiệm ảo (React Three Fiber/Three.js).

SCHEMA:
{
  "component": "VirtualExperimentVisualization",
  "title": "string",
  "description": "string",
  "config": {
    "scene": { "environment": "lab|space|abstract", "lighting": "standard|studio|outdoor" },
    "apparatus": [{ "id": "string", "type": "laser|lens|mirror|slit|detector|source", "position": "[x,y,z]", "rotation": "[x,y,z]", "params": {}, "interactive": "boolean" }],
    "particles": { "type": "photon|electron|wave", "count": "number", "color": "string", "wavelength": "number" },
    "measurements": [{ "id": "string", "type": "intensity|position|energy|angle", "detectorId": "string", "display": "graph|number|spectrum" }],
    "parameters": [{ "name": "string", "min": "number", "max": "number", "step": "number", "affects": "string[]" }],
    "procedure": [{ "step": "number", "instruction": "string", "highlight": "string[]", "autoNext": "boolean" }]
  },
  "data": {},
  "estimatedTime": "number",
  "complexity": "complex"
}`,
};

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: GenerateVisualizationRequest = await request.json();
    const { documentId, conceptId, type, title, description, config, complexity = 'medium' } = body;

    if (!documentId || !type || !title) {
      return NextResponse.json(
        { error: 'documentId, type, and title are required' },
        { status: 400 }
      );
    }

    // Get document content for context
    const chunks = vectorStore.getDocumentChunks(documentId);
    let contextText = '';
    if (chunks.length > 0) {
      const fullText = chunks.map(c => c.content).join('\n\n');
      const queryEmbedding = generateMockEmbedding(fullText.slice(0, 2000));
      const relatedChunks = vectorStore.search(queryEmbedding, {
        topK: 10,
        documentIds: [documentId],
        threshold: 0.1,
      });
      contextText = relatedChunks.map(({ chunk }) => chunk.content).join('\n\n');
    }

    // Get prompt template for visualization type
    const promptTemplate = VISUALIZATION_PROMPTS[type] || VISUALIZATION_PROMPTS.DIAGRAM_2D;

    // Generate visualization config using Anthropic
    const prompt = `${promptTemplate}\n\nTạo config cho trực quan hóa: ${title}\nMô tả: ${description || 'Không có'}\nĐộ phức tạp: ${complexity}\n\nNgữ cảnh tài liệu:\n${contextText.slice(0, 10000)}`;

    let vizConfig;
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: 'Tạo JSON config trực quan hóa.',
        config: {
          systemInstruction: prompt,
          maxOutputTokens: 6000,
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      });

      const content = response.text || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        vizConfig = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch (e) {
      console.error('Visualization generation failed, using mock:', e);
      vizConfig = generateMockVisualization(type, title, description, complexity, contextText);
    }

    // Merge with user-provided config
    const finalConfig = { ...vizConfig.config, ...config };

    return NextResponse.json({
      success: true,
      visualization: {
        id: `viz_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        type,
        title,
        description,
        config: finalConfig,
        data: vizConfig.data || {},
        component: vizConfig.component,
        complexity,
        estimatedTime: vizConfig.estimatedTime || 60,
        status: 'ready',
      },
      sourceDocumentId: documentId,
      generatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Visualization generation error:', error);
    return NextResponse.json(
      { error: 'Generation failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

function generateMockVisualization(
  type: string,
  title: string,
  description: string | undefined,
  complexity: string,
  context: string
) {
  const mockConfigs: Record<string, any> = {
    DIAGRAM_2D: {
      component: 'ComplexPlaneVisualization',
      config: {
        width: 600,
        height: 400,
        axes: { show: true, xRange: [-5, 5], yRange: [-5, 5], labels: { x: 'Re(z)', y: 'Im(z)' } },
        grid: { show: true, color: '#e5e7eb' },
        unitCircle: { show: true },
        points: [
          { x: 3, y: 4, label: '3+4i', color: '#3b82f6', radius: 8, modulus: 5, argument: 0.93 },
          { x: -2, y: 1, label: '-2+i', color: '#ef4444', radius: 8, modulus: 2.24, argument: 2.68 },
          { x: 1, y: -3, label: '1-3i', color: '#22c55e', radius: 8, modulus: 3.16, argument: -1.25 },
        ],
        vectors: [
          { from: { x: 0, y: 0 }, to: { x: 3, y: 4 }, color: '#3b82f6', label: 'z₁' },
          { from: { x: 0, y: 0 }, to: { x: -2, y: 1 }, color: '#ef4444', label: 'z₂' },
        ],
        regions: [
          { type: 'circle', params: { cx: 0, cy: 0, r: 1 }, fill: '#3b82f6', opacity: 0.1 },
        ],
        annotations: [
          { x: 0, y: 4.5, text: 'Mặt phẳng Argand', latex: false },
          { x: 3.5, y: 4.5, text: '|z₁| = 5', latex: true },
        ],
        interactions: { zoom: true, pan: true, hover: true, click: true },
      },
      data: { points: 3, vectors: 2 },
      estimatedTime: 30,
    },

    VECTOR_FIELD: {
      component: 'VectorFieldVisualization',
      config: {
        domain: { x: [-3, 3], y: [-3, 3] },
        field: { expression: 'f(z) = z²', components: { x: 'x² - y²', y: '2xy' } },
        arrows: { density: 15, scale: 0.3, color: '#6366f1' },
        streamlines: { show: true, count: 20, color: '#06b6d4' },
        potential: { show: false, expression: '' },
        singularities: [
          { x: 0, y: 0, type: 'saddle' },
        ],
      },
      data: {},
      estimatedTime: 45,
    },

    PHASE_PORTRAIT: {
      component: 'PhasePortraitVisualization',
      config: {
        system: { dx: 'y', dy: '-x - 0.1*y' }, // Damped harmonic oscillator
        domain: { x: [-3, 3], y: [-3, 3] },
        equilibria: [
          { x: 0, y: 0, type: 'spiral', eigenvalues: ['-0.05 + 0.998i', '-0.05 - 0.998i'] },
        ],
        trajectories: { count: 15, duration: 20, colorBy: 'time' },
        nullclines: { show: true, xColor: '#ef4444', yColor: '#3b82f6' },
        vectorField: { show: true, density: 12 },
      },
      data: {},
      estimatedTime: 60,
    },

    PARAMETER_GRAPH: {
      component: 'ParameterGraphVisualization',
      config: {
        xAxis: { key: 't', label: 'Tham số t', type: 'linear', domain: [0, 2 * Math.PI] },
        yAxis: { key: 'value', label: 'Giá trị', type: 'linear', domain: [-2, 2] },
        series: [
          { key: 'real', label: 'Re(e^{it})', color: '#3b82f6', data: Array.from({ length: 100 }, (_, i) => ({ x: i * 2 * Math.PI / 99, y: Math.cos(i * 2 * Math.PI / 99) })), lineType: 'solid' },
          { key: 'imag', label: 'Im(e^{it})', color: '#ef4444', data: Array.from({ length: 100 }, (_, i) => ({ x: i * 2 * Math.PI / 99, y: Math.sin(i * 2 * Math.PI / 99) })), lineType: 'dashed' },
        ],
        parameters: [
          { name: 'frequency', min: 0.5, max: 5, step: 0.1, default: 1, label: 'Tần số ω' },
          { name: 'amplitude', min: 0.5, max: 3, step: 0.1, default: 1, label: 'Biên độ A' },
        ],
        annotations: [
          { x: Math.PI/2, y: 0, text: 'e^{iπ/2} = i', type: 'point' },
          { x: Math.PI, y: -1, text: 'e^{iπ} = -1', type: 'point' },
        ],
        legend: { show: true, position: 'bottom' },
      },
      data: {},
      estimatedTime: 30,
    },

    SIMULATION: {
      component: 'PhysicsSimulationVisualization',
      config: {
        engine: { gravity: [0, 9.8], timestep: 1/60, iterations: 10 },
        bodies: [
          { type: 'circle', position: [300, 100], velocity: [0, 0], mass: 1, restitution: 0.8, friction: 0.1, color: '#3b82f6', label: 'Quả bóng' },
          { type: 'rectangle', position: [200, 400], velocity: [0, 0], mass: 0, restitution: 0.5, friction: 0.3, color: '#6b7280', label: 'Sàn' },
        ],
        constraints: [],
        forces: [{ type: 'gravity', params: {} }, { type: 'drag', params: { coefficient: 0.01 } }],
        graphs: [
          { title: 'Độ cao theo thời gian', xKey: 'time', yKey: 'height', color: '#3b82f6' },
          { title: 'Vận tốc theo thời gian', xKey: 'time', yKey: 'velocity', color: '#ef4444' },
        ],
        controls: { play: true, reset: true, step: true, speed: 1 },
      },
      data: {},
      estimatedTime: 90,
    },

    ANIMATION: {
      component: 'MathAnimationVisualization',
      config: {
        duration: 10,
        loop: true,
        keyframes: [
          { time: 0, transforms: { translate: [0, 0], rotate: 0, scale: 1 }, style: { opacity: 1, color: '#3b82f6', strokeWidth: 2 } },
          { time: 0.25, transforms: { translate: [2, 0], rotate: Math.PI/2, scale: 1 }, style: { opacity: 1, color: '#06b6d4', strokeWidth: 2 } },
          { time: 0.5, transforms: { translate: [0, 0], rotate: Math.PI, scale: 1 }, style: { opacity: 1, color: '#ef4444', strokeWidth: 2 } },
          { time: 0.75, transforms: { translate: [-2, 0], rotate: 3*Math.PI/2, scale: 1 }, style: { opacity: 1, color: '#22c55e', strokeWidth: 2 } },
          { time: 1, transforms: { translate: [0, 0], rotate: 2*Math.PI, scale: 1 }, style: { opacity: 1, color: '#3b82f6', strokeWidth: 2 } },
        ],
        elements: [
          { id: 'point', type: 'circle', initial: { cx: 0, cy: 0, r: 8 }, animations: [{ property: 'cx', from: 0, to: 2, easing: 'ease-in-out' }] },
          { id: 'formula', type: 'formula', initial: { x: 0, y: 3, text: 'e^{iθ}' }, animations: [] },
        ],
        syncWith: 'time',
        formulaDisplay: { show: true, latex: 'e^{iθ} = cos θ + i sin θ', position: [0, 3] },
      },
      data: {},
      estimatedTime: 45,
    },

    VIRTUAL_EXPERIMENT: {
      component: 'VirtualExperimentVisualization',
      config: {
        scene: { environment: 'lab', lighting: 'studio' },
        apparatus: [
          { id: 'laser', type: 'laser', position: [-3, 0, 0], rotation: [0, 0, 0], params: { wavelength: 632.8, power: 5 }, interactive: true },
          { id: 'slit', type: 'slit', position: [0, 0, 0], rotation: [0, 0, 0], params: { width: 0.1, separation: 0.5 }, interactive: true },
          { id: 'screen', type: 'detector', position: [3, 0, 0], rotation: [0, 0, 0], params: { width: 2, height: 1 }, interactive: false },
        ],
        particles: { type: 'photon', count: 10000, color: '#ef4444', wavelength: 632.8 },
        measurements: [
          { id: 'intensity', type: 'intensity', detectorId: 'screen', display: 'graph' },
          { id: 'pattern', type: 'position', detectorId: 'screen', display: 'spectrum' },
        ],
        parameters: [
          { name: 'wavelength', min: 400, max: 700, step: 1, affects: ['particles.wavelength', 'measurements.pattern'] },
          { name: 'slitWidth', min: 0.01, max: 1, step: 0.01, affects: ['slit.params.width', 'measurements.pattern'] },
          { name: 'slitSeparation', min: 0.1, max: 2, step: 0.01, affects: ['slit.params.separation', 'measurements.pattern'] },
        ],
        procedure: [
          { step: 1, instruction: 'Chọn bước sóng laser', highlight: ['laser'], autoNext: false },
          { step: 2, instruction: 'Điều chỉnh khe hở', highlight: ['slit'], autoNext: false },
          { step: 3, instruction: 'Quan sát mẫu giao thoa trên màn', highlight: ['screen'], autoNext: false },
          { step: 4, instruction: 'Đo cường độ tại các vân sáng/tối', highlight: ['screen'], autoNext: false },
        ],
      },
      data: {},
      estimatedTime: 120,
    },
  };

  return mockConfigs[type] || mockConfigs.DIAGRAM_2D;
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    description: 'Auto-generate visualizations for math/physics concepts',
    types: [
      'MINDMAP', 'FLOWCHART', 'CHART', 'DIAGRAM_2D', 'DIAGRAM_3D',
      'SIMULATION', 'ANIMATION', 'VIRTUAL_EXPERIMENT',
      'PARAMETER_GRAPH', 'MOLECULAR_MODEL', 'CIRCUIT_DIAGRAM',
      'VECTOR_FIELD', 'PHASE_PORTRAIT'
    ],
    complexities: ['simple', 'medium', 'complex'],
    examples: {
      DIAGRAM_2D: 'Mặt phẳng phức, đồ thị hàm số, hình học giải tích',
      DIAGRAM_3D: 'Bề mặt Riemann, hàm phức 3D, không gian pha',
      VECTOR_FIELD: 'Trường vector gradient, dòng chảy, điện từ',
      PHASE_PORTRAIT: 'Hệ vi phân, dao động, ổn định',
      PARAMETER_GRAPH: 'Đồ thị tham số, biến đổi Fourier, đáp ứng tần số',
      SIMULATION: 'Mô phỏng vật lý, cơ học, nhiệt động lực học',
      ANIMATION: 'Chứng minh hình học, biến đổi Fourier, hội tụ chuỗi',
      VIRTUAL_EXPERIMENT: 'Giao thoa, nhiễu xạ, hiệu ứng photoelectric',
    },
  });
}