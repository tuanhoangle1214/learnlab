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

    const progress = await prisma.progressData.findUnique({
      where: { userId },
      include: {
        topics: {
          orderBy: { updatedAt: 'desc' },
        },
        subject: {
          select: { id: true, name: true, code: true, color: true, icon: true },
        },
      },
    });

    // If no progress data exists, create default
    if (!progress) {
      const newProgress = await prisma.progressData.create({
        data: {
          userId,
          totalStudyTime: 0,
          sessionsCount: 0,
          averageScore: 0,
          streakDays: 0,
          strengths: [],
          weaknesses: [],
        },
        include: {
          topics: true,
          subject: {
            select: { id: true, name: true, code: true, color: true, icon: true },
          },
        },
      });
      return NextResponse.json({ success: true, progress: newProgress });
    }

    return NextResponse.json({
      success: true,
      progress,
    });
  } catch (error) {
    console.error('Get progress error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}