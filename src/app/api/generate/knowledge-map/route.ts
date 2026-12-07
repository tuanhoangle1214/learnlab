import { NextRequest, NextResponse } from 'next/server';
import { Anthropic } from '@anthropic-ai/sdk';
import { vectorStore, generateMockEmbedding } from '@/lib/vector-store';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'sk-ant-dev-key-placeholder',
});

interface GenerateKnowledgeMapRequest {
  documentId: string;
  subjectId?: string;
  layout?: 'hierarchical' | 'radial' | 'force-directed' | 'circular';
  maxNodes?: number;
  includeFormulas?: boolean;
  includeExamples?: boolean;
}

const KNOWLEDGE_MAP_PROMPT = `Bạn là chuyên gia tạo bản đồ tri thức (knowledge map) cho Toán học/Vật lý.

YÊU CẦU:
1. Trả về JSON hợp lệ với nodes và edges
2. Tiếng Việt hoàn toàn
3. Nodes: khái niệm, định lý, công thức, ví dụ, ứng dụng
4. Edges: mối quan hệ (is-a, part-of, requires, leads-to, example-of, application-of, similar-to, contrasts-with)
5. Layout: {{LAYOUT}}
6. Tối đa {{MAX_NODES}} nodes
7. Mỗi node có: id, label, type, x, y, data (difficulty, importance, relatedFormulas, etc.)

TYPES NODE:
- concept: khái niệm cơ bản
- theorem: định lý, chính quy
- formula: công thức quan trọng
- definition: định nghĩa
- example: ví dụ minh họa
- application: ứng dụng thực tế
- prerequisite: kiến thức tiên quyết

TYPES EDGE:
- is_a: A là loại của B
- part_of: A là một phần của B
- requires: A yêu cầu B (tiên quyết)
- leads_to: A dẫn đến B
- example_of: A là ví dụ của B
- application_of: A là ứng dụng của B
- similar_to: A tương tự B
- contrasts_with: A tương phản với B

SCHEMA:
{
  "title": "string",
  "nodes": [
    {
      "id": "string",
      "label": "string",
      "type": "concept|theorem|formula|definition|example|application|prerequisite",
      "x": "number",
      "y": "number",
      "data": {
        "difficulty": "basic|intermediate|advanced",
        "importance": "number (1-10)",
        "relatedFormulas": ["string"],
        "description": "string",
        "pageRef": "number|null",
        "sectionRef": "string|null"
      }
    }
  ],
  "edges": [
    {
      "id": "string",
      "source": "string",
      "target": "string",
      "type": "is_a|part_of|requires|leads_to|example_of|application_of|similar_to|contrasts_with",
      "label": "string",
      "data": { "strength": "number (0-1)" }
    }
  ],
  "layout": "string"
}`;

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: GenerateKnowledgeMapRequest = await request.json();
    const {
      documentId,
      subjectId,
      layout = 'hierarchical',
      maxNodes = 30,
      includeFormulas = true,
      includeExamples = true,
    } = body;

    if (!documentId) {
      return NextResponse.json(
        { error: 'documentId is required' },
        { status: 400 }
      );
    }

    // Get document content
    const chunks = vectorStore.getDocumentChunks(documentId);
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    const fullText = chunks.map(c => c.content).join('\n\n');

    // Get relevant chunks
    const queryEmbedding = generateMockEmbedding(fullText.slice(0, 2000));
    const relatedChunks = vectorStore.search(queryEmbedding, {
      topK: 20,
      documentIds: [documentId],
      threshold: 0.1,
    });

    const contextText = relatedChunks.map(({ chunk }) => chunk.content).join('\n\n');

    // Call Anthropic to generate knowledge map
    const prompt = KNOWLEDGE_MAP_PROMPT
      .replace('{{LAYOUT}}', layout)
      .replace('{{MAX_NODES}}', maxNodes.toString());

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 8000,
      temperature: 0.4,
      system: prompt,
      messages: [
        {
          role: 'user',
          content: `Tạo bản đồ tri thức từ tài liệu sau (tối đa ${maxNodes} nodes, layout: ${layout}):\n\n${contextText.slice(0, 15000)}`
        }
      ],
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';

    let mapData;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        mapData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found');
      }
    } catch (parseError) {
      console.error('Failed to parse knowledge map JSON:', parseError);
      mapData = generateMockKnowledgeMap(documentId, fullText, maxNodes, layout);
    }

    // Add layout positions if not present
    if (!mapData.nodes.some((n: any) => n.x !== undefined)) {
      mapData.nodes = positionNodes(mapData.nodes, layout);
    }

    return NextResponse.json({
      success: true,
      knowledgeMap: mapData,
      sourceDocumentId: documentId,
      generatedAt: new Date().toISOString(),
      stats: {
        nodes: mapData.nodes.length,
        edges: mapData.edges.length,
        nodeTypes: countNodeTypes(mapData.nodes),
        layout,
      },
    });

  } catch (error) {
    console.error('Knowledge map generation error:', error);
    return NextResponse.json(
      { error: 'Generation failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

function generateMockKnowledgeMap(documentId: string, text: string, maxNodes: number, layout: string) {
  const topics = extractKeyTopics(text, maxNodes);
  const nodes = topics.map((topic, i) => ({
    id: `n${i + 1}`,
    label: topic.label,
    type: topic.type,
    x: 0,
    y: 0,
    data: {
      difficulty: topic.difficulty,
      importance: topic.importance,
      relatedFormulas: topic.formulas,
      description: topic.description,
      pageRef: topic.pageRef,
      sectionRef: topic.sectionRef,
    },
  }));

  const edges = generateEdges(nodes);

  return {
    title: `Bản đồ tri thức: ${documentId}`,
    nodes,
    edges,
    layout,
  };
}

function extractKeyTopics(text: string, maxNodes: number) {
  const topics: any[] = [];
  const lines = text.split('\n');

  // Common math/physics concepts in Vietnamese
  const conceptPatterns = [
    { pattern: /số phức|complex number/i, label: 'Số phức', type: 'concept', difficulty: 'basic', importance: 9 },
    { pattern: /mặt phẳng phức|complex plane/i, label: 'Mặt phẳng phức', type: 'concept', difficulty: 'basic', importance: 8 },
    { pattern: /hàm giải tích|holomorphic|analytic/i, label: 'Hàm giải tích', type: 'concept', difficulty: 'advanced', importance: 10 },
    { pattern: /cauchy-riemann/i, label: 'Điều kiện Cauchy-Riemann', type: 'theorem', difficulty: 'advanced', importance: 10 },
    { pattern: /hàm mũ phức|e\^z|exp\(z\)/i, label: 'Hàm mũ phức', type: 'formula', difficulty: 'intermediate', importance: 9 },
    { pattern: /lượng giác phức|sin z|cos z/i, label: 'Hàm lượng giác phức', type: 'formula', difficulty: 'intermediate', importance: 8 },
    { pattern: /logarit phức|log z/i, label: 'Logarit phức', type: 'formula', difficulty: 'advanced', importance: 7 },
    { pattern: /chuỗi taylor|taylor series/i, label: 'Chuỗi Taylor', type: 'theorem', difficulty: 'advanced', importance: 9 },
    { pattern: /chuỗi laurent|laurent series/i, label: 'Chuỗi Laurent', type: 'theorem', difficulty: 'advanced', importance: 9 },
    { pattern: /thặng dư|residue/i, label: 'Thặng dư', type: 'concept', difficulty: 'advanced', importance: 10 },
    { pattern: /định lý thặng dư|residue theorem/i, label: 'Định lý thặng dư', type: 'theorem', difficulty: 'advanced', importance: 10 },
    { pattern: /tích phân đường|contour integral/i, label: 'Tích phân đường', type: 'concept', difficulty: 'intermediate', importance: 9 },
    { pattern: /định lý cauchy|cauchy theorem/i, label: 'Định lý Cauchy', type: 'theorem', difficulty: 'advanced', importance: 10 },
    { pattern: /công thức cauchy|cauchy integral formula/i, label: 'Công thức tích phân Cauchy', type: 'formula', difficulty: 'advanced', importance: 9 },
    { pattern: /điểm kỳ dị|singularity/i, label: 'Điểm kỳ dị', type: 'concept', difficulty: 'advanced', importance: 8 },
    { pattern: /cực|pole/i, label: 'Cực', type: 'concept', difficulty: 'advanced', importance: 9 },
    { pattern: /tích phân thực|real integral/i, label: 'Tích phân thực', type: 'application', difficulty: 'advanced', importance: 9 },
    { pattern: /biến đổi fourier|fourier transform/i, label: 'Biến đổi Fourier', type: 'application', difficulty: 'advanced', importance: 8 },
    { pattern: /biến đổi laplace|laplace transform/i, label: 'Biến đổi Laplace', type: 'application', difficulty: 'advanced', importance: 8 },
    { pattern: /weierstrass/i, label: 'Định lý Weierstrass', type: 'theorem', difficulty: 'advanced', importance: 7 },
    { pattern: /hội tụ đều|uniform convergence/i, label: 'Hội tụ đều', type: 'concept', difficulty: 'intermediate', importance: 7 },
    { pattern: /miền đơn liên|simply connected/i, label: 'Miền đơn liên', type: 'definition', difficulty: 'intermediate', importance: 7 },
    { pattern: /nhánh chính|principal branch/i, label: 'Nhánh chính', type: 'definition', difficulty: 'advanced', importance: 6 },
    { pattern: /đường cong keyhole|keyhole contour/i, label: 'Đường cong keyhole', type: 'example', difficulty: 'advanced', importance: 7 },
  ];

  for (const cp of conceptPatterns) {
    if (cp.pattern.test(text)) {
      topics.push({
        label: cp.label,
        type: cp.type,
        difficulty: cp.difficulty,
        importance: cp.importance,
        formulas: extractRelatedFormulas(text, cp.label),
        description: `Khái niệm quan trọng: ${cp.label}`,
        pageRef: null,
        sectionRef: null,
      });
    }
  }

  // Sort by importance and limit
  topics.sort((a, b) => b.importance - a.importance);
  return topics.slice(0, maxNodes);
}

function extractRelatedFormulas(text: string, concept: string): string[] {
  const formulas: string[] = [];
  const conceptLower = concept.toLowerCase();

  // Common formulas mapping
  const formulaMap: Record<string, string[]> = {
    'cauchy-riemann': ['∂u/∂x = ∂v/∂y', '∂u/∂y = -∂v/∂x'],
    'hàm mũ phức': ['e^z = e^x(cos y + i sin y)'],
    'hàm lượng giác phức': ['sin z = (e^{iz} - e^{-iz})/(2i)', 'cos z = (e^{iz} + e^{-iz})/2'],
    'logarit phức': ['Log z = ln|z| + i arg(z)'],
    'chuỗi taylor': ['f(z) = Σ a_n (z-z₀)ⁿ', 'a_n = f^{(n)}(z₀)/n!'],
    'chuỗi laurent': ['f(z) = Σ_{n=-∞}^{∞} a_n (z-z₀)ⁿ'],
    'thặng dư': ['Res(f, z₀) = a_{-1}', 'Res(f, z₀) = lim (z-z₀)f(z)'],
    'định lý thặng dư': ['∫_γ f(z) dz = 2πi Σ Res(f, z_k)'],
    'tích phân đường': ['∫_γ f(z) dz = ∫_a^b f(γ(t))γ\'(t) dt'],
    'định lý cauchy': ['∫_γ f(z) dz = 0'],
    'công thức cauchy': ['f(a) = 1/(2πi) ∫_γ f(z)/(z-a) dz'],
    'biến đổi fourier': ['F(ω) = ∫ f(t)e^{-iωt} dt'],
    'biến đổi laplace': ['L(s) = ∫_0^∞ f(t)e^{-st} dt'],
  };

  return formulaMap[conceptLower] || [];
}

function generateEdges(nodes: any[]) {
  const edges: any[] = [];
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  // Define relationships based on concept types and labels
  const relationships: Array<{source: string, target: string, type: string, label: string, strength: number}> = [];

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const n1 = nodes[i];
      const n2 = nodes[j];

      // Check for known relationships
      const rel = findRelationship(n1.label, n2.label);
      if (rel) {
        relationships.push({ source: n1.id, target: n2.id, ...rel });
      }
    }
  }

  // Convert to edges
  relationships.forEach((r, i) => {
    edges.push({
      id: `e${i + 1}`,
      source: r.source,
      target: r.target,
      type: r.type,
      label: r.label,
      data: { strength: r.strength },
    });
  });

  return edges;
}

function findRelationship(label1: string, label2: string): {type: string, label: string, strength: number} | null {
  const l1 = label1.toLowerCase();
  const l2 = label2.toLowerCase();

  // Prerequisite relationships
  if (l1.includes('số phức') && l2.includes('mặt phẳng')) return { type: 'part_of', label: 'được biểu diễn trên', strength: 0.9 };
  if (l1.includes('số phức') && l2.includes('hàm giải tích')) return { type: 'requires', label: 'là miền xác định của', strength: 0.9 };
  if (l1.includes('cauchy-riemann') && l2.includes('hàm giải tích')) return { type: 'requires', label: 'điều kiện cần đủ cho', strength: 1.0 };
  if (l1.includes('hàm giải tích') && l2.includes('chuỗi taylor')) return { type: 'leads_to', label: 'có thể triển khai thành', strength: 0.9 };
  if (l1.includes('hàm giải tích') && l2.includes('chuỗi laurent')) return { type: 'leads_to', label: 'có thể triển khai thành', strength: 0.9 };
  if (l1.includes('chuỗi laurent') && l2.includes('thặng dư')) return { type: 'part_of', label: 'hệ số a_{-1} là', strength: 1.0 };
  if (l1.includes('thặng dư') && l2.includes('định lý thặng dư')) return { type: 'part_of', label: 'là thành phần chính của', strength: 1.0 };
  if (l1.includes('tích phân đường') && l2.includes('định lý cauchy')) return { type: 'part_of', label: 'là cơ sở của', strength: 0.8 };
  if (l1.includes('định lý cauchy') && l2.includes('công thức cauchy')) return { type: 'leads_to', label: 'dẫn đến', strength: 0.9 };
  if (l1.includes('định lý thặng dư') && l2.includes('tích phân thực')) return { type: 'application_of', label: 'ứng dụng tính', strength: 0.9 };
  if (l1.includes('hàm mũ phức') && l2.includes('hàm lượng giác phức')) return { type: 'similar_to', label: 'liên quan chặt chẽ với', strength: 0.8 };
  if (l1.includes('biến đổi fourier') && l2.includes('tích phân thực')) return { type: 'application_of', label: 'ứng dụng của', strength: 0.7 };

  return null;
}

function positionNodes(nodes: any[], layout: string) {
  const positioned = [...nodes];
  const centerX = 400;
  const centerY = 300;

  switch (layout) {
    case 'hierarchical':
      // Top-down hierarchy
      const levels = groupByLevel(positioned);
      levels.forEach((levelNodes, level) => {
        const y = 100 + level * 150;
        levelNodes.forEach((node, i) => {
          node.x = centerX - (levelNodes.length - 1) * 100 + i * 200;
          node.y = y;
        });
      });
      break;

    case 'radial':
      // Radial from center
      positioned.forEach((node, i) => {
        const angle = (i / positioned.length) * 2 * Math.PI;
        const radius = 100 + (node.data?.importance || 5) * 30;
        node.x = centerX + radius * Math.cos(angle);
        node.y = centerY + radius * Math.sin(angle);
      });
      break;

    case 'force-directed':
      // Simple force-directed (random initial)
      positioned.forEach((node, i) => {
        node.x = centerX + (Math.random() - 0.5) * 400;
        node.y = centerY + (Math.random() - 0.5) * 300;
      });
      break;

    case 'circular':
      positioned.forEach((node, i) => {
        const angle = (i / positioned.length) * 2 * Math.PI;
        node.x = centerX + 250 * Math.cos(angle);
        node.y = centerY + 250 * Math.sin(angle);
      });
      break;
  }

  return positioned;
}

function groupByLevel(nodes: any[]) {
  const levels: any[][] = [[], [], []]; // basic, intermediate, advanced

  nodes.forEach(node => {
    switch (node.data?.difficulty) {
      case 'basic': levels[0].push(node); break;
      case 'intermediate': levels[1].push(node); break;
      case 'advanced': levels[2].push(node); break;
      default: levels[1].push(node);
    }
  });

  return levels.filter(l => l.length > 0);
}

function countNodeTypes(nodes: any[]) {
  const counts: Record<string, number> = {};
  nodes.forEach(n => {
    counts[n.type] = (counts[n.type] || 0) + 1;
  });
  return counts;
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    description: 'Auto-generate knowledge maps from document content',
    layouts: ['hierarchical', 'radial', 'force-directed', 'circular'],
    nodeTypes: ['concept', 'theorem', 'formula', 'definition', 'example', 'application', 'prerequisite'],
    edgeTypes: ['is_a', 'part_of', 'requires', 'leads_to', 'example_of', 'application_of', 'similar_to', 'contrasts_with'],
    maxNodes: 50,
  });
}