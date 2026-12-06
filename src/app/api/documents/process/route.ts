import { NextRequest, NextResponse } from 'next/server';
import { processDocument, vectorStore } from '@/lib/vector-store';

/**
 * Process document text for RAG - extract, chunk, embed, store
 * In production: use pdf-parse, pdfjs-dist, or similar for real PDF processing
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentId, text, title, metadata } = body;

    if (!documentId || !text) {
      return NextResponse.json(
        { error: 'documentId and text are required' },
        { status: 400 }
      );
    }

    // Process document: chunk + embed + store
    const chunkCount = await processDocument(documentId, text, {
      ...metadata,
      type: 'text'
    });

    return NextResponse.json({
      success: true,
      documentId,
      chunkCount,
      message: `Processed ${chunkCount} chunks`
    });

  } catch (error) {
    console.error('Document processing error:', error);
    return NextResponse.json(
      { error: 'Processing failed', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json(
        { error: 'documentId required' },
        { status: 400 }
      );
    }

    vectorStore.removeDocument(documentId);

    return NextResponse.json({
      success: true,
      message: `Removed document ${documentId}`
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Delete failed', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    stats: {
      documents: vectorStore.getDocumentIds().length,
      totalChunks: vectorStore.getChunkCount(),
      documentIds: vectorStore.getDocumentIds()
    }
  });
}