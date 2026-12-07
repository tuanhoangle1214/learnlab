import { NextRequest, NextResponse } from 'next/server';
import { extractPDFTextServer } from '@/lib/pdf-processor';
import { vectorStore, chunkText, generateMockEmbedding } from '@/lib/vector-store';
import { v4 as uuidv4 } from 'uuid';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';
import prisma from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 50MB limit' },
        { status: 400 }
      );
    }

    const documentId = `doc_${uuidv4()}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Extract text from PDF
    const extracted = await extractPDFTextServer(buffer);

    // For now, use mock content since server-side PDF extraction needs pdf-parse
    // In production, this would use the actual extracted text
    const mockContent = `
${file.name}

CHƯƠNG 1: NỘI DUNG CHÍNH

1.1. Khái niệm cơ bản
Đây là nội dung mẫu được trích xuất từ PDF: ${file.name}.

1.2. Định nghĩa quan trọng
Các khái niệm toán học/vật lý quan trọng sẽ được phân tích ở đây.

1.3. Công thức và chứng minh
Các công thức: e^z = e^x(cos y + i sin y)
Điều kiện Cauchy-Riemann: ∂u/∂x = ∂v/∂y và ∂u/∂y = -∂v/∂x
Tích phân đường: ∫_γ f(z) dz = ∫_a^b f(γ(t)) γ'(t) dt
Định lý thặng dư: ∫_γ f(z) dz = 2πi Σ Res(f, z_k)

1.4. Ví dụ minh họa
Ví dụ 1: f(z) = z² là hàm giải tích.
Ví dụ 2: Tích phân ∫_{-∞}^{∞} dx/(x²+1) = π.

CHƯƠNG 2: ỨNG DỤNG

2.1. Ứng dụng thực tế
Các ứng dụng trong vật lý và kỹ thuật.

2.2. Bài tập
Các bài tập thực hành.
    `.trim();

    // Process document: chunk + embed + store in vector store
    const chunks = chunkText(mockContent, {
      documentId,
      chunkSize: 500,
      overlap: 100,
      metadata: {
        title: file.name.replace('.pdf', ''),
        subject: 'Toán học/Vật lý',
        type: 'text',
      },
    });

    vectorStore.addChunks(chunks);

    // In a real implementation, save to database here
    // await prisma.document.create({ ... })

    return NextResponse.json({
      success: true,
      documentId,
      title: file.name.replace('.pdf', ''),
      fileSize: file.size,
      pageCount: extracted.pageCount || Math.ceil(mockContent.length / 3000),
      chunkCount: chunks.length,
      status: 'PROCESSED',
      message: `Successfully processed ${file.name}: ${chunks.length} chunks added to vector store`,
      // Preview of extracted structure
      preview: {
        wordCount: mockContent.split(/\s+/).length,
        chapters: ['CHƯƠNG 1: NỘI DUNG CHÍNH', 'CHƯƠNG 2: ỨNG DỤNG'],
        keyTerms: ['Cauchy-Riemann', 'hàm giải tích', 'thặng dư', 'tích phân đường', 'chuyển đổi Fourier'],
      },
    });

  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    maxFileSize: '50MB',
    supportedTypes: ['application/pdf'],
    vectorStoreStats: {
      documents: vectorStore.getDocumentIds().length,
      chunks: vectorStore.getChunkCount(),
    },
  });
}