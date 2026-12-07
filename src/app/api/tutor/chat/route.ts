import { GoogleGenAI } from '@google/genai';
import { vectorStore, generateMockEmbedding } from '@/lib/vector-store';
import { NextRequest } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

// Initialize Google GenAI client only if API key is available
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

// Stable model fallback chain
const MODEL_PRIMARY = 'gemini-2.0-flash';
const MODEL_FALLBACK = 'gemini-1.5-flash';

// Enhanced system prompt with better structure
const SYSTEM_PROMPT = `Bạn là AI Tutor của LearnLab - trợ lý học tập Toán học/Vật lý chuyên nghiệp.

NGUYÊN TẮC CỐT LÕI:
1. LUÔN trả lời bằng TIẾNG VIỆT
2. Ưu tiên KNOWLEDGE BASE (context cung cấp) làm nguồn chính
3. Nếu context không đủ → nói rõ "Tài liệu không đề cập chi tiết" rồi bổ sung kiến thức chung
4. Giải thích CẤU TRÚC: Định nghĩa → Ý nghĩa hình học/đại số → Ví dụ minh họa → Ứng dụng → Bài tập gợi ý
5. Dùng LaTeX: \\(inline\\) hoặc \\[display\\]
6. TRÍCH DẤN Nguồn: [Doc: tên tài liệu, Trang X, Section Y] khi dùng knowledge base
7. KHUYẾN KHÍCH tư duy chủ động: đặt câu hỏi ngược, gợi ý bước tiếp theo, kiểm tra hiểu bài

PHONG CÁCH:
- Thân thiện, kiên nhẫn, khuyến khích ("Bạn đang hiểu rất tốt!", "Câu hỏi hay!")
- Format rõ ràng: **bold**, *italic*, bullet points, code blocks, công thức canh giữa
- KẾT THÚC bằng: câu hỏi mở + gợi ý hành động cụ thể (ôn tập, làm bài, xem trực quan hóa)

CẤU TRÚC TRẢ LỜI MẪU:
**Định nghĩa**: ...
**Ý nghĩa**: ...
**Ví dụ**: ...
**Ứng dụng**: ...
**Gợi ý tiếp theo**: [Hành động 1] | [Hành động 2] | [Hành động 3]`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  documentIds?: string[];
  stream?: boolean;
  mode?: 'chat' | 'explain' | 'step-by-step' | 'check' | 'visualize' | 'prereq';
  context?: {
    currentTopic?: string;
    currentLesson?: string;
  };
}

interface SearchResult {
  chunk: any;
  score: number;
}

interface Citation {
  documentId: string;
  documentTitle?: string;
  page?: number;
  section?: string;
  quote: string;
  relevanceScore: number;
  chunkId: string;
}

interface FollowUpSuggestion {
  id: string;
  type: 'deeper' | 'example' | 'practice' | 'visualize' | 'prereq' | 'related' | 'next' | 'check';
  label: string;
  prompt: string;
  icon: string;
}

/**
 * Hybrid search: combine semantic search with keyword matching
 */
function hybridSearch(
  query: string,
  queryEmbedding: number[],
  options: { topK?: number; documentIds?: string[]; threshold?: number } = {}
): SearchResult[] {
  const { topK = 8, documentIds, threshold = 0.2 } = options;

  // Semantic search
  const semanticResults = vectorStore.search(queryEmbedding, { topK: topK * 2, documentIds, threshold });

  // Keyword search (simple TF-IDF style)
  const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const keywordResults: SearchResult[] = [];

  let candidateChunks: any[] = [];
  if (documentIds && documentIds.length > 0) {
    for (const docId of documentIds) {
      candidateChunks.push(...vectorStore.getDocumentChunks(docId));
    }
  } else {
    candidateChunks = Array.from((vectorStore as any).chunks.values());
  }

  for (const chunk of candidateChunks) {
    const content = chunk.content.toLowerCase();
    let score = 0;
    for (const word of queryWords) {
      const count = (content.match(new RegExp(word, 'g')) || []).length;
      score += count * 0.1;
    }
    // Normalize by content length
    score = score / Math.max(1, Math.log(chunk.content.length));
    if (score > 0.05) {
      keywordResults.push({ chunk, score: Math.min(score, 1) });
    }
  }

  keywordResults.sort((a, b) => b.score - a.score);

  // Combine with weighted scores (70% semantic, 30% keyword)
  const combined = new Map<string, { result: SearchResult; combinedScore: number }>();

  for (const { chunk, score } of semanticResults) {
    combined.set(chunk.id, { result: { chunk, score }, combinedScore: score * 0.7 });
  }

  for (const { chunk, score } of keywordResults.slice(0, topK)) {
    const existing = combined.get(chunk.id);
    if (existing) {
      existing.combinedScore += score * 0.3;
    } else {
      combined.set(chunk.id, { result: { chunk, score }, combinedScore: score * 0.3 });
    }
  }

  return Array.from(combined.values())
    .filter(v => v.combinedScore >= threshold)
    .sort((a, b) => b.combinedScore - a.combinedScore)
    .slice(0, topK)
    .map(v => v.result);
}

/**
 * Generate follow-up suggestions based on conversation context
 */
function generateFollowUpSuggestions(
  userMessage: string,
  assistantResponse: string,
  citations: Citation[],
  mode?: string
): FollowUpSuggestion[] {
  const suggestions: FollowUpSuggestion[] = [];
  const msgLower = userMessage.toLowerCase();
  const respLower = assistantResponse.toLowerCase();

  // Based on mode
  if (mode === 'explain' || msgLower.includes('giải thích') || msgLower.includes('là gì')) {
    suggestions.push(
      { id: 'ex1', type: 'example', label: 'Cho ví dụ minh họa', prompt: 'Cho ví dụ cụ thể về khái niệm này', icon: 'sparkles' },
      { id: 'ex2', type: 'visualize', label: 'Trực quan hóa', prompt: 'Gợi ý cách trực quan hóa khái niệm này', icon: 'brain' },
      { id: 'ex3', type: 'practice', label: 'Luyện tập', prompt: 'Cho tôi một bài tập áp dụng khái niệm này', icon: 'target' }
    );
  }

  if (mode === 'step-by-step' || msgLower.includes('giải') || msgLower.includes('bài tập')) {
    suggestions.push(
      { id: 'st1', type: 'deeper', label: 'Giải thích bước chi tiết hơn', prompt: 'Giải thích chi tiết hơn bước này', icon: 'lightbulb' },
      { id: 'st2', type: 'practice', label: 'Bài tập tương tự', prompt: 'Cho bài tập tương tự để tôi tự giải', icon: 'target' },
      { id: 'st3', type: 'check', label: 'Kiểm tra hiểu bài', prompt: 'Cho câu hỏi kiểm tra xem tôi có hiểu không', icon: 'check-circle' }
    );
  }

  if (mode === 'check' || msgLower.includes('kiểm tra') || msgLower.includes('hiểu')) {
    suggestions.push(
      { id: 'ch1', type: 'practice', label: 'Làm thêm bài tập', prompt: 'Cho thêm bài tập về chủ đề này', icon: 'target' },
      { id: 'ch2', type: 'related', label: 'Chủ đề liên quan', prompt: 'Các khái niệm liên quan cần nắm vững', icon: 'git-branch' },
      { id: 'ch3', type: 'next', label: 'Tiến độ tiếp theo', prompt: 'Tôi nên học gì tiếp theo?', icon: 'arrow-right' }
    );
  }

  if (mode === 'visualize' || msgLower.includes('trực quan') || msgLower.includes('hình')) {
    suggestions.push(
      { id: 'v1', type: 'deeper', label: 'Giải thích ý nghĩa hình học', prompt: 'Giải thích ý nghĩa hình học của biểu đồ này', icon: 'lightbulb' },
      { id: 'v2', type: 'example', label: 'Thay đổi tham số', prompt: 'Điều gì xảy ra nếu thay đổi tham số?', icon: 'sliders' },
      { id: 'v3', type: 'related', label: 'Biểu đồ liên quan', prompt: 'Các loại biểu đồ/trực quan hóa liên quan', icon: 'git-branch' }
    );
  }

  if (mode === 'prereq' || msgLower.includes('tiên quyết') || msgLower.includes('cần biết')) {
    suggestions.push(
      { id: 'p1', type: 'deeper', label: 'Giải thích kiến thức nền', prompt: 'Giải thích chi tiết kiến thức nền này', icon: 'lightbulb' },
      { id: 'p2', type: 'practice', label: 'Ôn tập kiến thức nền', prompt: 'Cho bài tập ôn tập kiến thức tiên quyết', icon: 'target' },
      { id: 'p3', type: 'next', label: 'Quay lại chủ đề chính', prompt: 'Quay lại giải thích khái niệm chính', icon: 'arrow-left' }
    );
  }

  // Based on citations
  if (citations.length > 0) {
    const docTitles = Array.from(new Set(citations.map(c => c.documentTitle).filter(Boolean)));
    if (docTitles.length > 0) {
      suggestions.push({
        id: 'doc1',
        type: 'related',
        label: `Xem thêm trong ${docTitles[0]}`,
        prompt: `Tìm kiếm thêm thông tin trong tài liệu ${docTitles[0]}`,
        icon: 'file-text'
      });
    }
  }

  // Default suggestions if none matched
  if (suggestions.length === 0) {
    suggestions.push(
      { id: 'd1', type: 'deeper', label: 'Giải thích sâu hơn', prompt: 'Giải thích chi tiết hơn về chủ đề này', icon: 'lightbulb' },
      { id: 'd2', type: 'example', label: 'Cho ví dụ', prompt: 'Cho ví dụ minh họa cụ thể', icon: 'sparkles' },
      { id: 'd3', type: 'practice', label: 'Luyện tập', prompt: 'Cho bài tập thực hành', icon: 'target' },
      { id: 'd4', type: 'visualize', label: 'Trực quan hóa', prompt: 'Gợi ý cách trực quan hóa', icon: 'brain' },
      { id: 'd5', type: 'check', label: 'Kiểm tra hiểu bài', prompt: 'Cho câu hỏi kiểm tra hiểu bài', icon: 'check-circle' }
    );
  }

  return suggestions.slice(0, 6);
}

/**
 * Detect question intent/mode from user message
 */
function detectMode(message: string): string {
  const msg = message.toLowerCase();

  if (msg.match(/^(giải|tính|tìm|làm sao|bài tập|ví dụ)/)) return 'step-by-step';
  if (msg.match(/^(giải thích|la gì|định nghĩa|ý nghĩa|khái niệm)/)) return 'explain';
  if (msg.match(/^(kiểm tra|test|quiz|hiểu|đúng không)/)) return 'check';
  if (msg.match(/^(trực quan|hình|biểu đồ|vẽ|mô phỏng)/)) return 'visualize';
  if (msg.match(/^(tiên quyết|cần biết|yêu cầu|kiến thức nền)/)) return 'prereq';

  return 'chat';
}

/**
 * Try calling Gemini with model fallback
 */
async function callGeminiWithFallback(ai: GoogleGenAI, model: string, params: any) {
  try {
    return await ai.models.generateContentStream({ model, ...params });
  } catch (error) {
    if (model === MODEL_PRIMARY) {
      console.warn(`Primary model ${MODEL_PRIMARY} failed, trying fallback ${MODEL_FALLBACK}:`, error);
      return await ai.models.generateContentStream({ model: MODEL_FALLBACK, ...params });
    }
    throw error;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const body: ChatRequest = await request.json();
    const { messages, documentIds, stream = true, mode: userMode, context } = body;

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    if (!lastUserMessage) {
      return new Response(JSON.stringify({ error: 'No user message found' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if AI is available
    if (!ai) {
      const fallbackResponse = `Xin lỗi, AI Tutor chưa được cấu hình (thiếu GEMINI_API_KEY).

Bạn vẫn có thể:
- Xem lại tài liệu trong mục **Tài liệu**
- Học các bài học có sẵn trong mục **Học tập**
- Luyện tập câu hỏi trong mục **Luyện tập**

Khi đã cấu hình API key, tôi sẽ sẵn sàng giúp bạn giải thích khái niệm, giải bài tập, và kiểm tra hiểu bài.`;

      if (!stream) {
        return new Response(JSON.stringify({
          content: fallbackResponse,
          citations: [],
          followUps: [],
          mode: 'chat',
          searchResults: 0,
          fallback: true
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Streaming fallback response
      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'meta', mode: 'chat', citationsCount: 0, searchResults: 0, fallback: true })}\n\n`));
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'citations', citations: [] })}\n\n`));
          // Simulate streaming
          const words = fallbackResponse.split(' ');
          let i = 0;
          const interval = setInterval(() => {
            if (i < words.length) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', content: words[i] + ' ' })}\n\n`));
              i++;
            } else {
              clearInterval(interval);
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'followups', followUps: [] })}\n\n`));
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done', fullContent: fallbackResponse })}\n\n`));
              controller.close();
            }
          }, 30);
        }
      });

      return new Response(readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        }
      });
    }

    // Detect mode if not provided
    const mode = userMode || detectMode(lastUserMessage.content);

    // Generate embedding for the query (works even without RAG data)
    const queryEmbedding = generateMockEmbedding(lastUserMessage.content);

    // Hybrid search for relevant chunks - gracefully handles empty vector store
    let searchResults: SearchResult[] = [];
    try {
      searchResults = hybridSearch(lastUserMessage.content, queryEmbedding, {
        topK: 8,
        documentIds,
        threshold: 0.15
      });
    } catch (searchError) {
      console.warn('Vector search failed, continuing without RAG:', searchError);
      searchResults = [];
    }

    // Build context and citations
    let contextText = '';
    const citations: Citation[] = [];

    if (searchResults.length > 0) {
      contextText = 'KIẾN THỨC TỪ TÀI LIỆU CỦA USER:\n\n';
      for (const { chunk, score } of searchResults) {
        const relevance = (score * 100).toFixed(0);
        const pageInfo = chunk.metadata.page ? `Trang ${chunk.metadata.page}` : '';
        const sectionInfo = chunk.metadata.section ? `Section ${chunk.metadata.section}` : '';
        const location = [pageInfo, sectionInfo].filter(Boolean).join(', ');

        contextText += `[Độ liên quan: ${relevance}%] ${location}\n${chunk.content}\n\n`;

        citations.push({
          documentId: chunk.documentId,
          documentTitle: chunk.metadata.title,
          page: chunk.metadata.page,
          section: chunk.metadata.section,
          quote: chunk.content.slice(0, 300),
          relevanceScore: score,
          chunkId: chunk.id,
        });
      }
      contextText += '---\nHãy dùng thông tin trên để trả lời. Nếu không đủ, hãy nói rõ và bổ sung từ kiến thức chung.\n';
    } else {
      contextText = 'KHÔNG CÓ DỮ LIỆU RAG (chưa nạp tài liệu hoặc vector store trống). Hãy trả lời dựa trên kiến thức chung của bạn về Toán/Vật lý.\n';
    }

    // Add conversation context if available
    if (context?.currentTopic) {
      contextText += `\nCHỦ ĐỀ ĐANG HỌC: ${context.currentTopic}\n`;
    }
    if (context?.currentLesson) {
      contextText += `BÀI HỌC: ${context.currentLesson}\n`;
    }

    // Prepare messages for Gemini
    const recentMessages = messages.slice(-12);
    const geminiContents = recentMessages.map((m, idx) => {
      let text = m.content;
      if (contextText && idx === recentMessages.length - 1 && m.role === 'user') {
        text = `${contextText}\n\nCHẾ ĐỘ: ${mode.toUpperCase()}\nCÂU HỎI: ${m.content}`;
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text }],
      };
    });

    while (geminiContents.length > 0 && geminiContents[0].role !== 'user') {
      geminiContents.shift();
    }

    // Call Gemini API with streaming and model fallback
    const responseStream = await callGeminiWithFallback(ai, MODEL_PRIMARY, {
      contents: geminiContents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        maxOutputTokens: 5000,
        temperature: 0.3,
      },
    });

    if (!stream) {
      let fullContent = '';
      for await (const chunk of responseStream) {
        if (chunk.text) { fullContent += chunk.text; }
      }

      // Generate follow-up suggestions
      const followUps = generateFollowUpSuggestions(
        lastUserMessage.content,
        fullContent,
        citations,
        mode
      );

      return new Response(JSON.stringify({
        content: fullContent,
        citations,
        followUps,
        mode,
        searchResults: searchResults.length,
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Streaming response with enhanced data
    const encoder = new TextEncoder();
    let fullResponse = '';

    const readable = new ReadableStream({
      async start(controller) {
        try {
          // Send metadata first
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            type: 'meta',
            mode,
            citationsCount: citations.length,
            searchResults: searchResults.length
          })}\n\n`));

          // Send citations
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'citations', citations })}\n\n`));

          for await (const chunk of responseStream) {
            if (chunk.text) { fullResponse += chunk.text; controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', content: chunk.text })}\n\n`)); }
          }

          // Generate and send follow-up suggestions
          const followUps = generateFollowUpSuggestions(
            lastUserMessage.content,
            fullResponse,
            citations,
            mode
          );
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'followups', followUps })}\n\n`));

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done', fullContent: fullResponse })}\n\n`));
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    });

  } catch (error) {
    console.error('Tutor API error:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function GET() {
  return new Response(JSON.stringify({
    status: 'ok',
    message: 'Enhanced Tutor API ready',
    apiKeyConfigured: !!GEMINI_API_KEY,
    primaryModel: MODEL_PRIMARY,
    fallbackModel: MODEL_FALLBACK,
    features: [
      'Hybrid search (semantic + keyword)',
      'Structured citations with relevance scores',
      'Follow-up suggestions',
      'Mode detection (explain, step-by-step, check, visualize, prereq)',
      'Conversation context awareness',
      'Graceful fallback when API key missing or RAG empty'
    ],
    vectorStoreStats: {
      documents: vectorStore.getDocumentIds().length,
      chunks: vectorStore.getChunkCount()
    }
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
}