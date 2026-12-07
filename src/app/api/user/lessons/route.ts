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
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const whereClause: any = { userId };
    if (subjectId) whereClause.subjectId = subjectId;
    if (documentId) whereClause.documentId = documentId;

    const lessons = await prisma.lesson.findMany({
      where: whereClause,
      include: {
        subject: {
          select: { id: true, name: true, code: true, color: true, icon: true },
        },
        document: {
          select: { id: true, title: true },
        },
        progress: {
          where: { userId },
          select: {
            currentSection: true,
            completedSections: true,
            timeSpent: true,
            lastAccessedAt: true,
            completedAt: true,
          },
        },
        _count: {
          select: { questions: true, visualizations: true, practiceSessions: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await prisma.lesson.count({ where: whereClause });

    return NextResponse.json({
      success: true,
      lessons,
      pagination: { total, limit, offset, hasMore: offset + limit < total },
    });
  } catch (error) {
    console.error('Get lessons error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}