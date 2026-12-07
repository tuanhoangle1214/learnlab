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

    const subjects = await prisma.subject.findMany({
      where: { userId },
      include: {
        _count: {
          select: { documents: true, lessons: true, knowledgeMaps: true },
        },
        progress: {
          select: {
            totalStudyTime: true,
            sessionsCount: true,
            averageScore: true,
            streakDays: true,
            topics: {
              select: {
                topicId: true,
                topicTitle: true,
                status: true,
                masteryLevel: true,
                timeSpent: true,
                questionsAttempted: true,
                questionsCorrect: true,
                lastReviewed: true,
                nextReviewDate: true,
                reviewCount: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      subjects,
    });
  } catch (error) {
    console.error('Get subjects error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}