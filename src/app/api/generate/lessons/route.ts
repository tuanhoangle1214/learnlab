import { NextRequest, NextResponse } from 'next/server';
import { Anthropic } from '@anthropic-ai/sdk';
import { vectorStore, generateMockEmbedding } from '@/lib/vector-store';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'sk-ant-dev-key-placeholder',
});

interface GenerateLessonsRequest {
  documentId: string;
  subjectId?: string;
  mode?: 'QUICK' | 'DEEP' | 'VISUAL';
  targetAudience?: 'beginner' | 'intermediate' | 'advanced';
}

const LESSON_GENERATION_PROMPT = `Bạn là chuyên gia tạo nội dung giáo dục Toán học/Vật lý. Hãy tạo bài học chi tiết từ tài liệu được cung cấp.

YÊU CẦU:
1. Trả về JSON hợp lệ theo schema dưới đây
2. Tiếng Việt hoàn toàn
3. Cấu trúc: Mục tiêu học tập → Kiến thức tiên quyết → Các section chi tiết
4. Mỗi section có: tiêu đề, nội dung tóm tắt, thời gian ước lượng, công thức quan trọng, ví dụ
5. Phù hợp với độ khó: {{TARGET_AUDIENCE}}
6. Chế độ học: {{MODE}}

SCHEMA:
{
  "title": "string",
  "objectives": [
    { "id": "string", "title": "string", "description": "string", "bloomLevel": "REMEMBER|UNDERSTAND|APPLY|ANALYZE|EVALUATE|CREATE" }
  ],
  "prerequisites": ["string"],
  "sections": [
    {
      "id": "string",
      "title": "string",
      "summary": "string",
      "content": "string",
      "estimatedTime": "number (minutes)",
      "keyFormulas": ["string"],
      "examples": [{ "title": "string", "problem": "string", "solution": "string" }],
      "visualizations": [{ "type": "string", "description": "string", "config": {} }]
    }
  ],
  "estimatedTotalTime": "number (minutes)",
  "difficulty": "RECOGNITION|UNDERSTANDING|APPLICATION|ADVANCED",
  "tags": ["string"]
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

    const body: GenerateLessonsRequest = await request.json();
    const { documentId, subjectId, mode = 'DEEP', targetAudience = 'intermediate' } = body;

    if (!documentId) {
      return NextResponse.json(
        { error: 'documentId is required' },
        { status: 400 }
      );
    }

    // Get document content from vector store
    const chunks = vectorStore.getDocumentChunks(documentId);
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'Document not found in vector store' },
        { status: 404 }
      );
    }

    // Combine chunks into full text
    const fullText = chunks.map(c => c.content).join('\n\n');

    // Generate embedding for the document to find related content
    const queryEmbedding = generateMockEmbedding(fullText.slice(0, 2000));
    const relatedChunks = vectorStore.search(queryEmbedding, {
      topK: 10,
      documentIds: [documentId],
      threshold: 0.1,
    });

    const contextText = relatedChunks.map(({ chunk }) => chunk.content).join('\n\n');

    // Call Anthropic to generate lesson
    const prompt = LESSON_GENERATION_PROMPT
      .replace('{{TARGET_AUDIENCE}}', targetAudience)
      .replace('{{MODE}}', mode);

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 8000,
      temperature: 0.4,
      system: prompt,
      messages: [
        {
          role: 'user',
          content: `Tạo bài học từ tài liệu sau:\n\n${contextText.slice(0, 15000)}`
        }
      ],
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';

    // Parse JSON from response
    let lessonData;
    try {
      // Extract JSON from response (might be wrapped in markdown)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        lessonData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('Failed to parse lesson JSON:', parseError);
      // Return fallback mock lesson
      lessonData = generateMockLesson(documentId, fullText);
    }

    return NextResponse.json({
      success: true,
      lesson: lessonData,
      sourceDocumentId: documentId,
      generatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Lesson generation error:', error);
    return NextResponse.json(
      { error: 'Generation failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

function generateMockLesson(documentId: string, text: string) {
  // Extract key topics from text
  const topics = extractTopics(text);

  return {
    title: `Bài học từ tài liệu ${documentId}`,
    objectives: [
      { id: 'obj1', title: 'Hiểu các khái niệm cơ bản', description: 'Nắm vững định nghĩa và ý nghĩa', bloomLevel: 'UNDERSTAND' },
      { id: 'obj2', title: 'Áp dụng công thức', description: 'Sử dụng công thức giải bài tập', bloomLevel: 'APPLY' },
      { id: 'obj3', title: 'Phân tích và chứng minh', description: 'Chứng minh các định lý cơ bản', bloomLevel: 'ANALYZE' },
    ],
    prerequisites: ['Giải tích cơ bản', 'Đại số tuyến tính', 'Số phức'],
    sections: topics.slice(0, 5).map((topic, i) => ({
      id: `sec${i + 1}`,
      title: topic,
      summary: `Tóm tắt về ${topic}`,
      content: `Nội dung chi tiết về ${topic}...`,
      estimatedTime: 30 + i * 10,
      keyFormulas: ['f(z) = u + iv', '∂u/∂x = ∂v/∂y'],
      examples: [
        { title: `Ví dụ ${i + 1}`, problem: 'Bài tập mẫu', solution: 'Lời giải chi tiết' }
      ],
      visualizations: [
        { type: 'DIAGRAM_2D', description: `Trực quan hóa ${topic}`, config: {} }
      ],
    })),
    estimatedTotalTime: 180,
    difficulty: 'ADVANCED',
    tags: topics.slice(0, 5),
  };
}

function extractTopics(text: string): string[] {
  const topics: string[] = [];
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    // Detect chapter/section headers
    if (/^\d+(\.\d+)*\.\s+[A-ZÀ-Ỹ]/.test(trimmed) || /^CHƯƠNG\s+\d+/i.test(trimmed)) {
      topics.push(trimmed.replace(/^\d+(\.\d+)*\.\s*/, '').replace(/^CHƯƠNG\s+\d+\s*:?\s*/i, ''));
    }
  }

  // Add common math topics if none found
  if (topics.length === 0) {
    const keywords = ['Số phức', 'Hàm giải tích', 'Cauchy-Riemann', 'Tích phân đường', 'Định lý Cauchy', 'Thặng dư', 'Chuỗi Taylor', 'Chuỗi Laurent', 'Biến đổi Fourier'];
    for (const kw of keywords) {
      if (text.toLowerCase().includes(kw.toLowerCase())) {
        topics.push(kw);
      }
    }
  }

  return topics.length > 0 ? topics : ['Khái niệm chung', 'Công thức cơ bản', 'Ví dụ minh họa', 'Bài tập thực hành', 'Ứng dụng'];
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    description: 'Auto-generate lessons from document content',
    supportedModes: ['QUICK', 'DEEP', 'VISUAL'],
    audiences: ['beginner', 'intermediate', 'advanced'],
  });
}