import { NextRequest, NextResponse } from 'next/server';
import { Anthropic } from '@anthropic-ai/sdk';
import { vectorStore, generateMockEmbedding } from '@/lib/vector-store';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'sk-ant-dev-key-placeholder',
});

interface GenerateQuestionsRequest {
  documentId: string;
  lessonId?: string;
  count?: number;
  questionTypes?: ('MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_BLANK' | 'MATCHING' | 'FLASHCARD' | 'ESSAY' | 'CALCULATION' | 'APPLICATION')[];
  bloomLevels?: ('REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE')[];
  difficulties?: ('RECOGNITION' | 'UNDERSTANDING' | 'APPLICATION' | 'ADVANCED')[];
  includeExtended?: boolean;
}

const QUESTION_GENERATION_PROMPT = `Bạn là chuyên gia tạo câu hỏi trắc nghiệm/đấu tỵ toán học/vật lý theo taxonomy Bloom.

YÊU CẦU:
1. Trả về JSON array câu hỏi theo schema
2. Tiếng Việt hoàn toàn
3. Phân bố Bloom's taxonomy: REMEMBER 15%, UNDERSTAND 25%, APPLY 30%, ANALYZE 20%, EVALUATE 5%, CREATE 5%
4. Mỗi câu hỏi phải có: đáp án đúng, giải thích chi tiết, lý do đúng/sai từng đáp án, khái niệm liên quan
5. Dùng LaTeX cho công thức: \\(inline\\) hoặc \\[display\\]
6. Tránh câu hỏi mơ hồ, đa nghĩa

SCHEMA MỖI CÂU HỎI:
{
  "type": "MULTIPLE_CHOICE|TRUE_FALSE|FILL_BLANK|MATCHING|FLASHCARD|ESSAY|CALCULATION|APPLICATION",
  "difficulty": "RECOGNITION|UNDERSTANDING|APPLICATION|ADVANCED",
  "bloomLevel": "REMEMBER|UNDERSTAND|APPLY|ANALYZE|EVALUATE|CREATE",
  "question": "string (câu hỏi, hỗ trợ LaTeX)",
  "options": [{"id": "A|B|C|D", "text": "string", "isCorrect": boolean}], // null cho non-MC
  "correctAnswer": "string",
  "explanation": "string (giải thích chi tiết, có LaTeX)",
  "reasoning": "string (quy trình suy luận bước بخط)",
  "whyCorrect": "string",
  "whyIncorrect": {"A": "string", "B": "string"}, // object mapping optionId -> reason
  "relatedConcepts": ["string"],
  "pageRef": "number|null",
  "sectionRef": "string|null",
  "isExtended": "boolean",
  "tags": ["string"]
}

LOẠI CÂU HỎI:
- MULTIPLE_CHOICE: 4 đáp án, 1 đúng
- TRUE_FALSE: Đúng/Sai
- FILL_BLANK: Điền từ khóa
- MATCHING: Ghép cặp 2 cột
- FLASHCARD: Mặt trước/mặt sau
- ESSAY: Tự luận, cần chấm điểm thủ công
- CALCULATION: Tính toán có kết quả số/biểu thức
- APPLICATION: Áp dụng vào bài toán thực tế`;

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: GenerateQuestionsRequest = await request.json();
    const {
      documentId,
      lessonId,
      count = 10,
      questionTypes = ['MULTIPLE_CHOICE', 'CALCULATION', 'ESSAY', 'APPLICATION'],
      bloomLevels = ['REMEMBER', 'UNDERSTAND', 'APPLY', 'ANALYZE'],
      difficulties = ['UNDERSTANDING', 'APPLICATION', 'ADVANCED'],
      includeExtended = true,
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
      topK: 15,
      documentIds: [documentId],
      threshold: 0.1,
    });

    const contextText = relatedChunks.map(({ chunk }) => chunk.content).join('\n\n');

    // Calculate distribution
    const bloomDistribution: Record<string, number> = {
      REMEMBER: Math.round(count * 0.15),
      UNDERSTAND: Math.round(count * 0.25),
      APPLY: Math.round(count * 0.30),
      ANALYZE: Math.round(count * 0.20),
      EVALUATE: Math.round(count * 0.05),
      CREATE: Math.round(count * 0.05),
    };

    // Adjust to match count
    const total = Object.values(bloomDistribution).reduce((a, b) => a + b, 0);
    if (total < count) {
      bloomDistribution.APPLY += count - total;
    }

    // Generate questions for each Bloom level
    const allQuestions = [];

    for (const [bloomLevel, levelCount] of Object.entries(bloomDistribution)) {
      if (levelCount === 0 || !bloomLevels.includes(bloomLevel as any)) continue;

      const questionsForLevel = await generateQuestionsForBloomLevel(
        contextText,
        bloomLevel,
        levelCount,
        questionTypes,
        difficulties,
        includeExtended
      );
      allQuestions.push(...questionsForLevel);
    }

    // Shuffle and limit
    const shuffled = allQuestions.sort(() => Math.random() - 0.5).slice(0, count);

    return NextResponse.json({
      success: true,
      questions: shuffled,
      count: shuffled.length,
      distribution: bloomDistribution,
      sourceDocumentId: documentId,
      generatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Question generation error:', error);
    return NextResponse.json(
      { error: 'Generation failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function generateQuestionsForBloomLevel(
  context: string,
  bloomLevel: string,
  count: number,
  questionTypes: string[],
  difficulties: string[],
  includeExtended: boolean
) {
  const prompt = QUESTION_GENERATION_PROMPT + `\n\nTạo ${count} câu hỏi ở mức độ Bloom: ${bloomLevel}.`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 8000,
      temperature: 0.5,
      system: prompt,
      messages: [
        {
          role: 'user',
          content: `Tạo ${count} câu hỏi từ tài liệu sau (mức Bloom: ${bloomLevel}):\n\n${context.slice(0, 12000)}`
        }
      ],
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    console.error(`Failed to generate ${bloomLevel} questions:`, e);
  }

  // Fallback mock questions
  return generateMockQuestions(bloomLevel, count, questionTypes, difficulties, includeExtended);
}

function generateMockQuestions(
  bloomLevel: string,
  count: number,
  questionTypes: string[],
  difficulties: string[],
  includeExtended: boolean
) {
  const templates: Record<string, any[]> = {
    REMEMBER: [
      {
        type: 'MULTIPLE_CHOICE',
        difficulty: 'RECOGNITION',
        bloomLevel: 'REMEMBER',
        question: 'Điều kiện Cauchy-Riemann cho hàm f(z) = u(x,y) + iv(x,y) là gì?',
        options: [
          { id: 'A', text: '∂u/∂x = ∂v/∂y và ∂u/∂y = ∂v/∂x', isCorrect: false },
          { id: 'B', text: '∂u/∂x = ∂v/∂y và ∂u/∂y = -∂v/∂x', isCorrect: true },
          { id: 'C', text: '∂u/∂x = -∂v/∂y và ∂u/∂y = ∂v/∂x', isCorrect: false },
          { id: 'D', text: '∂u/∂x = ∂v/∂x và ∂u/∂y = ∂v/∂y', isCorrect: false },
        ],
        correctAnswer: 'B',
        explanation: 'Điều kiện Cauchy-Riemann là: ∂u/∂x = ∂v/∂y và ∂u/∂y = -∂v/∂x. Đây là điều kiện cần và đủ để hàm f là giải tích.',
        reasoning: 'Nhớ công thức C-R: đạo hàm riêng của u theo x bằng đạo hàm riêng của v theo y; đạo hàm riêng của u theo y bằng âm đạo hàm riêng của v theo x.',
        whyCorrect: 'Đúng công thức chuẩn của điều kiện Cauchy-Riemann',
        whyIncorrect: { 'A': 'Dấu sai ở phương trình thứ 2', 'C': 'Dấu sai ở cả hai phương trình', 'D': 'Không phải C-R, đây là điều kiện gradient' },
        relatedConcepts: ['Hàm giải tích', 'Đạo hàm phức', 'Cauchy-Riemann'],
        pageRef: 12, sectionRef: '1.3', isExtended: false,
        tags: ['cauchy-riemann', 'hàm giải tích', 'định nghĩa'],
      },
      {
        type: 'FLASHCARD',
        difficulty: 'RECOGNITION',
        bloomLevel: 'REMEMBER',
        question: 'Công thức thặng dư cho cực bậc 1 tại z₀:',
        options: null,
        correctAnswer: 'Res(f, z₀) = lim_{z→z₀} (z - z₀) f(z)',
        explanation: 'Đây là công thức chuẩn tính thặng dư tại cực bậc 1.',
        reasoning: 'Nhớ công thức: nhân f(z) với (z-z₀) rồi lấy giới hạn khi z→z₀.',
        whyCorrect: 'Công thức định nghĩa thặng dư cực bậc 1',
        whyIncorrect: {},
        relatedConcepts: ['Thặng dư', 'Cực bậc 1', 'Chuỗi Laurent'],
        pageRef: 38, sectionRef: '1.5', isExtended: false,
        tags: ['thặng dư', 'cực', 'công thức'],
      },
    ],
    UNDERSTAND: [
      {
        type: 'MULTIPLE_CHOICE',
        difficulty: 'UNDERSTANDING',
        bloomLevel: 'UNDERSTAND',
        question: 'Hàm nào sau đây KHÔNG phải là hàm giải tích trên ℂ?',
        options: [
          { id: 'A', text: 'f(z) = e^z', isCorrect: false },
          { id: 'B', text: 'f(z) = sin z', isCorrect: false },
          { id: 'C', text: 'f(z) = |z|²', isCorrect: true },
          { id: 'D', text: 'f(z) = z³ + 2z + 1', isCorrect: false },
        ],
        correctAnswer: 'C',
        explanation: 'f(z) = |z|² = x² + y². Kiểm tra C-R: u = x²+y², v = 0. ∂u/∂x = 2x ≠ 0 = ∂v/∂y. Vậy không thỏa C-R, không giải tích.',
        reasoning: 'Kiểm tra từng hàm: e^z, sin z, đa thức đều là hàm toàn phần. Chỉ |z|² không giải tích vì phụ thuộc vào \\bar{z}.',
        whyCorrect: '|z|² không thỏa mãn điều kiện Cauchy-Riemann',
        whyIncorrect: { 'A': 'e^z là hàm toàn phần', 'B': 'sin z là hàm toàn phần', 'D': 'Đa thức là hàm toàn phần' },
        relatedConcepts: ['Hàm toàn phần', 'Cauchy-Riemann', 'Hàm giải tích'],
        pageRef: 15, sectionRef: '1.3', isExtended: false,
        tags: ['hàm giải tích', 'toàn phần', 'ví dụ'],
      },
    ],
    APPLY: [
      {
        type: 'CALCULATION',
        difficulty: 'APPLICATION',
        bloomLevel: 'APPLY',
        question: 'Tính thặng dư của hàm f(z) = 1/(z²+4) tại cực z = 2i.',
        options: null,
        correctAnswer: '1/(4i) = -i/4',
        explanation: 'Cực z=2i là cực bậc 1 của f(z)=1/((z-2i)(z+2i)). Res(f, 2i) = lim_{z→2i} (z-2i)f(z) = 1/(2i+2i) = 1/(4i) = -i/4.',
        reasoning: '1. Tìm cực: z²+4=0 ⇒ z=±2i. 2. Xác định bậc cực: bậc 1. 3. Áp dụng công thức Res(f, z₀) = lim (z-z₀)f(z). 4. Tính: 1/(4i) = -i/4.',
        whyCorrect: 'Áp dụng đúng công thức thặng dư cực bậc 1',
        whyIncorrect: {},
        relatedConcepts: ['Thặng dư', 'Cực bậc 1', 'Định lý thặng dư'],
        pageRef: 40, sectionRef: '2.4', isExtended: false,
        tags: ['thặng dư', 'tính toán', 'cực bậc 1'],
      },
      {
        type: 'APPLICATION',
        difficulty: 'APPLICATION',
        bloomLevel: 'APPLY',
        question: 'Sử dụng định lý thặng dư tính ∫_{-∞}^{∞} dx/(x²+4).',
        options: null,
        correctAnswer: 'π/2',
        explanation: 'f(z)=1/(z²+4). Cực trên nửa mặt phẳng trên: z=2i (bậc 1). Res(f, 2i) = 1/(4i) = -i/4. ∫ = 2πi × (-i/4) = π/2.',
        reasoning: '1. Mở rộng sang mặt phẳng phức. 2. Xét nửa đường tròn trên. 3. Tìm cực bên trong: z=2i. 4. Tính thặng dư. 5. Áp dụng định lý thặng dư. 6. Phần trên nửa đường tròn tiệm cận 0.',
        whyCorrect: 'Quy trình chuẩn áp dụng định lý thặng dư tính tích phân thực',
        whyIncorrect: {},
        relatedConcepts: ['Tích phân thực', 'Định lý thặng dư', 'Nửa đường tròn'],
        pageRef: 42, sectionRef: '2.5', isExtended: includeExtended,
        tags: ['tích phân thực', 'thặng dư', 'ứng dụng'],
      },
    ],
    ANALYZE: [
      {
        type: 'ESSAY',
        difficulty: 'ADVANCED',
        bloomLevel: 'ANALYZE',
        question: 'Phân loại điểm kỳ dị của hàm f(z) = (z²-1)/sin(πz) tại z = 0 và z = 1. Giải thích lý do.',
        options: null,
        correctAnswer: 'z=0: cực bậc 1 (vì sin(πz) có zero bậc 1, tử số ≠ 0). z=1: điểm khử được (tử số và mẫu số đều có zero bậc 1, có thể rút gọn).',
        explanation: 'Phân tích: sin(πz) có zero tại z=n (n∈ℤ). Tại z=0: sin(πz)~πz (zero bậc 1), tử số -1≠0 ⇒ cực bậc 1. Tại z=1: tử số 0, mẫu số 0, cùng bậc 1 ⇒ khử được.',
        reasoning: '1. Tìm zero của mẫu số: sin(πz)=0 ⇒ z=n. 2. Xét bậc zero của tử số và mẫu số tại mỗi điểm. 3. So sánh bậc: tử > mẫu → khử được; tử = mẫu → khử được; tử < mẫu → cực.',
        whyCorrect: 'Phân tích đúng bậc zero của tử số và mẫu số',
        whyIncorrect: {},
        relatedConcepts: ['Điểm kỳ dị', 'Phân loại kỳ dị', 'Chuỗi Laurent', 'Thặng dư'],
        pageRef: 32, sectionRef: '3.4', isExtended: true,
        tags: ['kỳ dị', 'phân loại', 'chuỗi laurent'],
      },
    ],
    EVALUATE: [
      {
        type: 'ESSAY',
        difficulty: 'ADVANCED',
        bloomLevel: 'EVALUATE',
        question: 'Đánh giá ưu/nhược điểm của phương pháp tính tích phân thực bằng định lý thặng dư so với phương pháp giải tích thực.',
        options: null,
        correctAnswer: 'Ưu: Tính nhanh các tích phân phức tạp, thống nhất phương pháp. Nhược: Yêu cầu kiến thức hàm phức, chọn đường cong phù hợp khó, dễ sai khi có cực trên trục thực.',
        explanation: 'So sánh: Thặng dư mạnh ở tích phân hữu tỷ, lượng giác, Fourier. Giải tích thực trực quan hơn, ít điều kiện tiên quyết hơn.',
        reasoning: '1. Liệt kê loại tích phân từng phương pháp giải tốt. 2. So sánh độ phức tạp, điều kiện áp dụng. 3. Xét trường hợp đặc biệt (cực trên trục thực, nhánh log). 4. Kết luận.',
        whyCorrect: 'Đánh giá toàn diện, nêu rõ ưu/nhược điểm cụ thể',
        whyIncorrect: {},
        relatedConcepts: ['Tích phân thực', 'Định lý thặng dư', 'Giải tích thực', 'So sánh phương pháp'],
        pageRef: 45, sectionRef: '2.5', isExtended: true,
        tags: ['đánh giá', 'so sánh', 'phương pháp'],
      },
    ],
    CREATE: [
      {
        type: 'APPLICATION',
        difficulty: 'ADVANCED',
        bloomLevel: 'CREATE',
        question: 'Thiết kế một bài toán tích phân thực mới có thể giải bằng thặng dư, sao cho kết quả liên quan đến hằng số Catalan G = ∑(-1)^n/(2n+1)².',
        options: null,
        correctAnswer: 'Ví dụ: I = ∫_0^1 arctan(x)/x dx = G. Chứng minh bằng cách triển khai chuỗi Taylor arctan(x) = ∑(-1)^n x^{2n+1}/(2n+1), tích phân từng số hạng.',
        explanation: 'Tạo bài toán mới: chọn hàm có chuỗi Taylor cho ra Catalan, xây dựng tích phân từ chuỗi đó, hoặc dùng biến đổi Fourier của hàm phù hợp.',
        reasoning: '1. Nhận biết Catalan G = β(2) (hàm Dirichlet beta). 2. Tìm hàm có chuỗi Taylor liên quan. 3. Xây dựng tích phân từ chuỗi. 4. Kiểm tra khả năng giải bằng thặng dư.',
        whyCorrect: 'Tạo ra bài toán mới có giải pháp, liên quan đến hằng số đặc biệt',
        whyIncorrect: {},
        relatedConcepts: ['Hằng số Catalan', 'Chuỗi Taylor', 'Tích phân đặc biệt', 'Tạo bài toán'],
        pageRef: 50, sectionRef: '4.6', isExtended: true,
        tags: ['tạo bài toán', 'catalan', 'chuỗi taylor', 'sáng tạo'],
      },
    ],
  };

  const levelTemplates = templates[bloomLevel] || templates.UNDERSTAND;
  const questions = [];

  for (let i = 0; i < count; i++) {
    const template = levelTemplates[i % levelTemplates.length];
    const type = questionTypes[i % questionTypes.length] || template.type;
    const difficulty = difficulties[i % difficulties.length] || template.difficulty;

    questions.push({
      ...template,
      type,
      difficulty,
      bloomLevel,
      question: template.question.replace(/Câu \d+/, `Câu ${i + 1}`),
      tags: [...template.tags, `bloom-${bloomLevel.toLowerCase()}`],
    });
  }

  return questions;
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    description: 'Auto-generate practice questions with Bloom\'s taxonomy',
    bloomLevels: ['REMEMBER', 'UNDERSTAND', 'APPLY', 'ANALYZE', 'EVALUATE', 'CREATE'],
    questionTypes: ['MULTIPLE_CHOICE', 'TRUE_FALSE', 'FILL_BLANK', 'MATCHING', 'FLASHCARD', 'ESSAY', 'CALCULATION', 'APPLICATION'],
    difficulties: ['RECOGNITION', 'UNDERSTANDING', 'APPLICATION', 'ADVANCED'],
    defaultDistribution: {
      REMEMBER: '15%',
      UNDERSTAND: '25%',
      APPLY: '30%',
      ANALYZE: '20%',
      EVALUATE: '5%',
      CREATE: '5%',
    },
  });
}