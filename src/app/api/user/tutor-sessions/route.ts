import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subjectId');
    const documentId = searchParams.get('documentId');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    const whereClause: any = { userId };
    if (subjectId) whereClause.subjectId = subjectId;
    if (documentId) whereClause.documentId = documentId;

    const sessions = await prisma.tutorSession.findMany({
      where: whereClause,
      include: {
        subject: {
          select: { id: true, name: true, code: true, color: true, icon: true },
        },
        document: {
          select: { id: true, title: true },
        },
        _count: {
          select: { messages: true },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          select: { role: true, content: true, createdAt: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await prisma.tutorSession.count({ where: whereClause });

    return NextResponse.json({
      success: true,
      sessions,
      pagination: { total, limit, offset, hasMore: offset + limit < total },
    });
  } catch (error) {
    console.error('Get tutor sessions error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}