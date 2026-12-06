import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create a demo user
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@learnlab.app' },
    update: {},
    create: {
      email: 'demo@learnlab.app',
      name: 'Demo User',
      passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', // 'password123'
      role: 'USER',
    },
  });
  console.log('✅ Created demo user:', demoUser.email);

  // Create user preferences
  await prisma.userPreferences.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      theme: 'system',
      language: 'vi',
      learningMode: 'DEEP',
      notifications: true,
      spacedRepetition: true,
      dailyGoalMinutes: 30,
      autoPlayNext: false,
      soundEnabled: true,
    },
  });
  console.log('✅ Created user preferences');

  // Create subjects
  const subjects = await Promise.all([
    prisma.subject.upsert({
      where: { userId_code: { userId: demoUser.id, code: 'COMPLEX_ANALYSIS' } },
      update: {},
      create: {
        userId: demoUser.id,
        name: 'Giải tích phức',
        code: 'COMPLEX_ANALYSIS',
        description: 'Hàm giải tích, tích phân đường, chuỗi Taylor/Laurent, định lý thặng dư',
        color: '#8b5cf6',
        icon: 'function',
      },
    }),
    prisma.subject.upsert({
      where: { userId_code: { userId: demoUser.id, code: 'QUANTUM_PHYSICS' } },
      update: {},
      create: {
        userId: demoUser.id,
        name: 'Vật lý lượng tử',
        code: 'QUANTUM_PHYSICS',
        description: 'Cơ học lượng tử, phương trình Schrödinger, toán tử, không gian Hilbert',
        color: '#06b6d4',
        icon: 'atom',
      },
    }),
    prisma.subject.upsert({
      where: { userId_code: { userId: demoUser.id, code: 'MATH_ANALYSIS' } },
      update: {},
      create: {
        userId: demoUser.id,
        name: 'Giải tích thực',
        code: 'MATH_ANALYSIS',
        description: 'Giới hạn, liên tục, vi phân, tích phân, chuỗi số, chuỗi hàm',
        color: '#10b981',
        icon: 'calculator',
      },
    }),
  ]);
  console.log('✅ Created subjects:', subjects.map(s => s.name).join(', '));

  // Create sample documents
  const documents = await Promise.all([
    prisma.document.create({
      data: {
        userId: demoUser.id,
        subjectId: subjects[0].id,
        title: 'Hàm giải tích',
        originalName: 'HÀM GIẢI TÍCH.pdf',
        filePath: '/uploads/HAM_GIAI_TICH.pdf',
        fileSize: 1024000,
        mimeType: 'application/pdf',
        pageCount: 45,
        status: 'PROCESSED',
        extractedText: 'Mock extracted text for HÀM GIẢI TÍCH.pdf...',
        structure: {
          chapters: [
            { title: 'Chương 1: Hàm số phức và hàm giải tích', page: 1 },
            { title: 'Chương 2: Tích phân đường', page: 15 },
            { title: 'Chương 3: Chuỗi Taylor và Laurent', page: 28 },
            { title: 'Chương 4: Định lý thặng dư', page: 38 },
          ],
        },
        analysis: {
          topics: ['Số phức', 'Hàm giải tích', 'Điều kiện Cauchy-Riemann', 'Chuỗi Taylor', 'Chuỗi Laurent', 'Thặng dư'],
          difficulty: 'ADVANCED',
          estimatedStudyHours: 12,
        },
        processedAt: new Date(),
      },
    }),
    prisma.document.create({
      data: {
        userId: demoUser.id,
        subjectId: subjects[0].id,
        title: 'Tích phân hàm biến phức',
        originalName: 'TÍCH PHÂN HÀM BIẾN PHỨC.pdf',
        filePath: '/uploads/TICH_PHAN_HAM_BIEN_PHUC.pdf',
        fileSize: 1200000,
        mimeType: 'application/pdf',
        pageCount: 52,
        status: 'PROCESSED',
        extractedText: 'Mock extracted text for TÍCH PHÂN HÀM BIẾN PHỨC.pdf...',
        structure: {
          chapters: [
            { title: 'Chương 1: Tích phân đường', page: 1 },
            { title: 'Chương 2: Định lý Cauchy', page: 12 },
            { title: 'Chương 3: Công thức tích phân Cauchy', page: 22 },
            { title: 'Chương 4: Định lý thặng dư', page: 32 },
            { title: 'Chương 5: Ứng dụng tính tích phân thực', page: 42 },
          ],
        },
        analysis: {
          topics: ['Tích phân đường', 'Định lý Cauchy', 'Công thức Cauchy', 'Thặng dư', 'Tích phân thực'],
          difficulty: 'ADVANCED',
          estimatedStudyHours: 15,
        },
        processedAt: new Date(),
      },
    }),
    prisma.document.create({
      data: {
        userId: demoUser.id,
        subjectId: subjects[0].id,
        title: 'Chuỗi và Thặng dư',
        originalName: 'CHUỖI VÀ THẶNG DƯ.pdf',
        filePath: '/uploads/CHUOI_VA_THANG_DU.pdf',
        fileSize: 980000,
        mimeType: 'application/pdf',
        pageCount: 38,
        status: 'PROCESSED',
        extractedText: 'Mock extracted text for CHUỖI VÀ THẶNG DƯ.pdf...',
        structure: {
          chapters: [
            { title: 'Chương 1: Chuỗi số và giới hạn', page: 1 },
            { title: 'Chương 2: Chuỗi hàm và hội tụ đều', page: 10 },
            { title: 'Chương 3: Chuỗi Taylor', page: 18 },
            { title: 'Chương 4: Chuỗi Laurent', page: 24 },
            { title: 'Chương 5: Thặng dư Cauchy', page: 30 },
          ],
        },
        analysis: {
          topics: ['Chuỗi số', 'Hội tụ đều', 'Chuỗi Taylor', 'Chuỗi Laurent', 'Thặng dư'],
          difficulty: 'ADVANCED',
          estimatedStudyHours: 10,
        },
        processedAt: new Date(),
      },
    }),
    prisma.document.create({
      data: {
        userId: demoUser.id,
        subjectId: subjects[1].id,
        title: 'Ứng dụng thặng dư tính tích phân thực',
        originalName: 'ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC.pdf',
        filePath: '/uploads/UNG_DUNG_THANG_DU.pdf',
        fileSize: 1100000,
        mimeType: 'application/pdf',
        pageCount: 42,
        status: 'PROCESSED',
        extractedText: 'Mock extracted text for ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC.pdf...',
        structure: {
          chapters: [
            { title: 'Chương 1: Tích phân hữu tỷ hàm cos, sin', page: 1 },
            { title: 'Chương 2: Tích phân hữu tỷ trên (-∞, ∞)', page: 10 },
            { title: 'Chương 3: Tích phân có hàm lượng giác', page: 18 },
            { title: 'Chương 4: Tích phân dạng x^{α-1} R(x)', page: 26 },
            { title: 'Chương 5: Tích phân chủ giá trị Cauchy', page: 32 },
            { title: 'Chương 6: Ứng dụng vật lý', page: 38 },
          ],
        },
        analysis: {
          topics: ['Tích phân thực', 'Biến đổi Fourier', 'Biến đổi Laplace', 'Vật lý lượng tử'],
          difficulty: 'ADVANCED',
          estimatedStudyHours: 12,
        },
        processedAt: new Date(),
      },
    }),
  ]);
  console.log('✅ Created documents:', documents.map(d => d.title).join(', '));

  // Create sample lessons
  const lessons = await Promise.all([
    prisma.lesson.create({
      data: {
        userId: demoUser.id,
        documentId: documents[0].id,
        subjectId: subjects[0].id,
        title: 'Chương 1: Hàm số phức và hàm giải tích',
        objectives: [
          { id: 'obj1', title: 'Hiểu khái niệm số phức và mặt phẳng phức', completed: false },
          { id: 'obj2', title: 'Nắm vững điều kiện Cauchy-Riemann', completed: false },
          { id: 'obj3', title: 'Biết xác định hàm giải tích', completed: false },
          { id: 'obj4', title: 'Áp dụng hàm mũ, lượng giác phức', completed: false },
        ],
        prerequisites: ['Số thực', 'Giới hạn hàm số', 'Đạo hàm cơ bản'],
        sections: [
          { id: 's1', title: '1.1. Số phức và mặt phẳng phức', content: '...', estimatedTime: 30 },
          { id: 's2', title: '1.2. Hàm số phức', content: '...', estimatedTime: 25 },
          { id: 's3', title: '1.3. Hàm giải tích (Holomorphic)', content: '...', estimatedTime: 40 },
          { id: 's4', title: '1.4. Hàm mũ, lượng giác, logarithm phức', content: '...', estimatedTime: 35 },
          { id: 's5', title: '1.5. Chuỗi Taylor và Laurent', content: '...', estimatedTime: 45 },
        ],
        mode: 'DEEP',
        estimatedTime: 175,
      },
    }),
    prisma.lesson.create({
      data: {
        userId: demoUser.id,
        documentId: documents[1].id,
        subjectId: subjects[0].id,
        title: 'Chương 2: Tích phân đường và định lý Cauchy',
        objectives: [
          { id: 'obj1', title: 'Hiểu tích phân đường trên mặt phẳng phức', completed: false },
          { id: 'obj2', title: 'Áp dụng định lý Cauchy', completed: false },
          { id: 'obj3', title: 'Sử dụng công thức tích phân Cauchy', completed: false },
        ],
        prerequisites: ['Hàm giải tích', 'Tích phân Riemann', 'Đường cong phức'],
        sections: [
          { id: 's1', title: '2.1. Đường cong và tích phân đường', content: '...', estimatedTime: 35 },
          { id: 's2', title: '2.2. Định lý Cauchy', content: '...', estimatedTime: 40 },
          { id: 's3', title: '2.3. Công thức tích phân Cauchy', content: '...', estimatedTime: 45 },
          { id: 's4', title: '2.4. Định lý thặng dư Cauchy', content: '...', estimatedTime: 50 },
          { id: 's5', title: '2.5. Ứng dụng tính tích phân thực', content: '...', estimatedTime: 40 },
        ],
        mode: 'DEEP',
        estimatedTime: 210,
      },
    }),
  ]);
  console.log('✅ Created lessons:', lessons.map(l => l.title).join(', '));

  // Create sample practice questions
  const questions = await Promise.all([
    prisma.practiceQuestion.create({
      data: {
        userId: demoUser.id,
        documentId: documents[0].id,
        lessonId: lessons[0].id,
        type: 'MULTIPLE_CHOICE',
        difficulty: 'UNDERSTANDING',
        bloomLevel: 'UNDERSTAND',
        question: 'Hàm nào sau đây là hàm giải tích trên toàn mặt phẳng phức?',
        options: [
          { id: 'A', text: 'f(z) = |z|²', isCorrect: false },
          { id: 'B', text: 'f(z) = \\bar{z}', isCorrect: false },
          { id: 'C', text: 'f(z) = e^z', isCorrect: true },
          { id: 'D', text: 'f(z) = Re(z)', isCorrect: false },
        ],
        correctAnswer: 'C',
        explanation: 'Hàm e^z là hàm toàn phần (entire function), giải tích trên mọi mặt phẳng phức. Các hàm còn lại không thỏa mãn điều kiện Cauchy-Riemann.',
        reasoning: 'Để xác định hàm giải tích, ta kiểm tra điều kiện Cauchy-Riemann: ∂u/∂x = ∂v/∂y và ∂u/∂y = -∂v/∂x. Với f(z)=e^z=e^x(cos y + i sin y), ta có u=e^x cos y, v=e^x sin y. Dễ kiểm tra thấy thỏa mãn C-R.',
        whyCorrect: 'e^z là hàm toàn phần, đạo hàm tồn tại ở mọi điểm',
        whyIncorrect: {
          'A': '|z|² = x²+y² không thỏa C-R vì ∂u/∂x=2x ≠ 0=∂v/∂y',
          'B': '\\bar{z}=x-iy không thỏa C-R vì ∂u/∂x=1 ≠ -1=∂v/∂y',
          'D': 'Re(z)=x không thỏa C-R vì ∂u/∂x=1 ≠ 0=∂v/∂y',
        },
        relatedConcepts: ['Hàm toàn phần', 'Điều kiện Cauchy-Riemann', 'Hàm mũ phức'],
        pageRef: 12,
        sectionRef: '1.3',
        isExtended: false,
        tags: ['hàm giải tích', 'cauchy-riemann', 'hàm mũ'],
      },
    }),
    prisma.practiceQuestion.create({
      data: {
        userId: demoUser.id,
        documentId: documents[0].id,
        lessonId: lessons[0].id,
        type: 'CALCULATION',
        difficulty: 'APPLICATION',
        bloomLevel: 'APPLY',
        question: 'Tính thặng dư của hàm f(z) = 1/(z²+1) tại cực z = i.',
        options: undefined,
        correctAnswer: '-i/2',
        explanation: 'Cực z=i là cực bậc 1. Res(f, i) = lim_{z→i} (z-i)f(z) = lim_{z→i} (z-i)/((z-i)(z+i)) = 1/(2i) = -i/2.',
        reasoning: 'Xác định cực: z²+1=0 ⇒ z=±i. Cực z=i bậc 1. Công thức thặng dư cực bậc 1: Res(f, z₀) = lim_{z→z₀} (z-z₀)f(z).',
        whyCorrect: 'Áp dụng đúng công thức thặng dư cực bậc 1',
        whyIncorrect: {},
        relatedConcepts: ['Thặng dư', 'Cực bậc 1', 'Định lý thặng dư'],
        pageRef: 38,
        sectionRef: '1.5',
        isExtended: false,
        tags: ['thặng dư', 'cực', 'chuỗi laurent'],
      },
    }),
    prisma.practiceQuestion.create({
      data: {
        userId: demoUser.id,
        documentId: documents[1].id,
        lessonId: lessons[1].id,
        type: 'ESSAY',
        difficulty: 'ADVANCED',
        bloomLevel: 'ANALYZE',
        question: 'Chứng minh định lý Cauchy: Nếu f giải tích trên miền đơn liên D và γ là đường kín trong D, thì ∫_γ f(z) dz = 0.',
        options: undefined,
        correctAnswer: 'Xem chứng minh chi tiết trong tài liệu. Ý tưởng: dùng định lý Green và điều kiện Cauchy-Riemann.',
        explanation: 'Chứng minh dùng định lý Green: ∫_γ f(z)dz = ∫∫_D (∂v/∂x - ∂u/∂y) dxdy + i∫∫_D (∂u/∂x + ∂v/∂y) dxdy = 0 nhờ C-R.',
        reasoning: 'Viết f=u+iv, dz=dx+idy. Tích phân đường thành tích phân đôi, áp dụng định lý Green, dùng C-R để các tích phân bằng 0.',
        whyCorrect: 'Chứng minh đúng quy trình: Green → C-R → kết luận',
        whyIncorrect: {},
        relatedConcepts: ['Định lý Cauchy', 'Định lý Green', 'Miền đơn liên', 'Điều kiện Cauchy-Riemann'],
        pageRef: 12,
        sectionRef: '2.2',
        isExtended: true,
        tags: ['định lý cauchy', 'chứng minh', 'miền đơn liên'],
      },
    }),
    prisma.practiceQuestion.create({
      data: {
        userId: demoUser.id,
        documentId: documents[3].id,
        lessonId: null,
        type: 'CALCULATION',
        difficulty: 'APPLICATION',
        bloomLevel: 'APPLY',
        question: 'Tính ∫_{-∞}^{∞} dx/(x⁴+1) bằng phương pháp thặng dư.',
        options: undefined,
        correctAnswer: 'π/√2',
        explanation: 'Cực của 1/(z⁴+1) trên nửa mặt phẳng trên: z₁=e^{iπ/4}, z₂=e^{i3π/4}. Tính thặng dư tại hai cực này, áp dụng định lý thặng dư.',
        reasoning: 'z⁴+1=0 ⇒ z=e^{iπ/4}, e^{i3π/4}, e^{i5π/4}, e^{i7π/4}. Hai cực trên: e^{iπ/4}, e^{i3π/4}. Tính Res tại từng cực, cộng lại, nhân 2πi.',
        whyCorrect: 'Xác định đúng các cực, tính đúng thặng dư, áp dụng đúng định lý thặng dư',
        whyIncorrect: {},
        relatedConcepts: ['Tích phân thực', 'Thặng dư', 'Nửa đường tròn', 'Định lý thặng dư'],
        pageRef: 10,
        sectionRef: '4.2',
        isExtended: false,
        tags: ['tích phân thực', 'thặng dư', 'biến đổi fourier'],
      },
    }),
  ]);
  console.log('✅ Created practice questions:', questions.length);

  // Create sample spaced repetition items
  for (const question of questions) {
    await prisma.spacedRepetitionItem.upsert({
      where: { userId_questionId: { userId: demoUser.id, questionId: question.id } },
      update: {},
      create: {
        userId: demoUser.id,
        questionId: question.id,
        interval: 1,
        easeFactor: 2.5,
        repetitions: 0,
        nextReview: new Date(),
        status: 'NEW',
      },
    });
  }
  console.log('✅ Created spaced repetition items');

  // Create sample progress data
  await prisma.progressData.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      totalStudyTime: 7200, // 2 hours
      sessionsCount: 5,
      averageScore: 78.5,
      streakDays: 3,
      lastStudyDate: new Date(),
      strengths: ['Hàm giải tích', 'Chuỗi Taylor'],
      weaknesses: ['Tích phân thực', 'Biến đổi Fourier'],
    },
  });
  console.log('✅ Created progress data');

  // Create sample topic progress
  const topics = [
    { topicId: 'complex_numbers', topicTitle: 'Số phức và mặt phẳng phức', mastery: 85 },
    { topicId: 'cauchy_riemann', topicTitle: 'Điều kiện Cauchy-Riemann', mastery: 72 },
    { topicId: 'holomorphic', topicTitle: 'Hàm giải tích', mastery: 68 },
    { topicId: 'complex_integral', topicTitle: 'Tích phân đường', mastery: 45 },
    { topicId: 'cauchy_theorem', topicTitle: 'Định lý Cauchy', mastery: 38 },
    { topicId: 'residue', topicTitle: 'Thặng dư và định lý thặng dư', mastery: 52 },
    { topicId: 'real_integrals', topicTitle: 'Ứng dụng tính tích phân thực', mastery: 30 },
  ];

  const progress = await prisma.progressData.findUnique({ where: { userId: demoUser.id } });
  if (progress) {
    for (const topic of topics) {
      await prisma.topicProgress.upsert({
        where: { progressId_topicId: { progressId: progress.id, topicId: topic.topicId } },
        update: {},
        create: {
          progressId: progress.id,
          topicId: topic.topicId,
          topicTitle: topic.topicTitle,
          status: topic.mastery >= 80 ? 'MASTERED' : topic.mastery >= 50 ? 'IN_PROGRESS' : 'NOT_STARTED',
          masteryLevel: topic.mastery,
          timeSpent: Math.floor(Math.random() * 3600) + 600,
          questionsAttempted: Math.floor(Math.random() * 20) + 5,
          questionsCorrect: Math.floor(Math.random() * 15) + 3,
          lastReviewed: new Date(Date.now() - Math.random() * 7 * 86400000),
          reviewCount: Math.floor(Math.random() * 5),
        },
      });
    }
  }
  console.log('✅ Created topic progress');

  // Create sample achievements
  const achievements = [
    { type: 'STREAK', title: 'Người kiên trì', description: 'Học liên tục 3 ngày', icon: 'zap', metadata: { streakDays: 3 } },
    { type: 'COMPLETION', title: 'Người bắt đầu', description: 'Hoàn thành bài học đầu tiên', icon: 'book-open', metadata: { lessonsCompleted: 1 } },
    { type: 'MASTERY', title: 'Thành thạo số phức', description: 'Đạt 80% mastery chủ đề Số phức', icon: 'award', metadata: { topicId: 'complex_numbers', mastery: 85 } },
  ];

  for (const ach of achievements) {
    await prisma.achievement.create({
      data: {
        userId: demoUser.id,
        type: ach.type as any,
        title: ach.title,
        description: ach.description,
        icon: ach.icon,
        metadata: ach.metadata,
      },
    });
  }
  console.log('✅ Created achievements');

  // Create sample knowledge maps
  await prisma.knowledgeMap.create({
    data: {
      userId: demoUser.id,
      documentId: documents[0].id,
      subjectId: subjects[0].id,
      title: 'Bản đồ tri thức: Giải tích phức - Chương 1',
      nodes: [
        { id: 'n1', label: 'Số phức', type: 'concept', x: 100, y: 100, data: { difficulty: 'basic' } },
        { id: 'n2', label: 'Mặt phẳng phức', type: 'concept', x: 300, y: 100, data: { difficulty: 'basic' } },
        { id: 'n3', label: 'Hàm số phức', type: 'concept', x: 200, y: 250, data: { difficulty: 'intermediate' } },
        { id: 'n4', label: 'Cauchy-Riemann', type: 'theorem', x: 100, y: 400, data: { difficulty: 'advanced' } },
        { id: 'n5', label: 'Hàm giải tích', type: 'concept', x: 300, y: 400, data: { difficulty: 'advanced' } },
        { id: 'n6', label: 'Hàm mũ phức', type: 'concept', x: 200, y: 550, data: { difficulty: 'intermediate' } },
        { id: 'n7', label: 'Chuỗi Taylor', type: 'theorem', x: 100, y: 700, data: { difficulty: 'advanced' } },
        { id: 'n8', label: 'Chuỗi Laurent', type: 'theorem', x: 300, y: 700, data: { difficulty: 'advanced' } },
      ],
      edges: [
        { id: 'e1', source: 'n1', target: 'n2', label: 'được biểu diễn trên' },
        { id: 'e2', source: 'n1', target: 'n3', label: 'là miền xác định của' },
        { id: 'e3', source: 'n3', target: 'n4', label: 'thỏa mãn' },
        { id: 'e4', source: 'n4', target: 'n5', label: 'điều kiện cần đủ cho' },
        { id: 'e5', source: 'n5', target: 'n6', label: 'ví dụ điển hình' },
        { id: 'e6', source: 'n5', target: 'n7', label: 'có thể triển khai thành' },
        { id: 'e7', source: 'n5', target: 'n8', label: 'có thể triển khai thành' },
      ],
      layout: 'hierarchical',
    },
  });
  console.log('✅ Created knowledge map');

  // Create sample visualizations
  await Promise.all([
    prisma.visualization.create({
      data: {
        userId: demoUser.id,
        documentId: documents[0].id,
        lessonId: lessons[0].id,
        type: 'DIAGRAM_2D',
        title: 'Mặt phẳng phức và số phức',
        description: 'Trực quan hóa số phức trên mặt phẳng Argand',
        config: { showAxes: true, showGrid: true, unitCircle: true },
        data: { points: [{ x: 3, y: 4, label: '3+4i', modulus: 5, argument: 0.93 }] },
        component: 'ComplexPlaneVisualization',
        complexity: 'simple',
        estimatedTime: 30,
        status: 'ready',
      },
    }),
    prisma.visualization.create({
      data: {
        userId: demoUser.id,
        documentId: documents[1].id,
        lessonId: lessons[1].id,
        type: 'PHASE_PORTRAIT',
        title: 'Tích phân đường trên mặt phẳng phức',
        description: 'Mô phỏng tích phân đường theo các đường cong khác nhau',
        config: { showPath: true, showVectorField: true, animate: true },
        data: { paths: [{ points: [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }], closed: false }] },
        component: 'ContourIntegralVisualization',
        complexity: 'medium',
        estimatedTime: 60,
        status: 'ready',
      },
    }),
    prisma.visualization.create({
      data: {
        userId: demoUser.id,
        documentId: documents[3].id,
        type: 'PARAMETER_GRAPH',
        title: 'Biến đổi Fourier và đáp ứng tần số',
        description: 'Trực quan hóa biến đổi Fourier của các hàm phổ biến',
        config: { showFrequencyDomain: true, showTimeDomain: true, interactive: true },
        data: { functions: ['rect', 'gaussian', 'sinc', 'exponential'] },
        component: 'FourierTransformVisualization',
        complexity: 'complex',
        estimatedTime: 90,
        status: 'ready',
      },
    }),
  ]);
  console.log('✅ Created visualizations');

  // Create sample notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: demoUser.id,
        type: 'STUDY_REMINDER',
        title: 'Đã đến giờ học!',
        message: 'Hôm nay bạn chưa học. Hãy dành 30 phút để ôn tập Giải tích phức.',
        actionUrl: '/dashboard/learning',
      },
    }),
    prisma.notification.create({
      data: {
        userId: demoUser.id,
        type: 'REVIEW_DUE',
        title: 'Có 5 thẻ cần ôn tập',
        message: 'Hệ thống lặp lại ngắt quãng gợi ý bạn ôn tập 5 câu hỏi hôm nay.',
        actionUrl: '/dashboard/practice?mode=spaced_repetition',
      },
    }),
    prisma.notification.create({
      data: {
        userId: demoUser.id,
        type: 'ACHIEVEMENT',
        title: 'Thành tựu mới: Người kiên trì!',
        message: 'Bạn đã học liên tục 3 ngày. Tiếp tục duy trì nhé!',
        actionUrl: '/dashboard/progress',
      },
    }),
  ]);
  console.log('✅ Created notifications');

  // Create sample tutor sessions
  await prisma.tutorSession.create({
    data: {
      userId: demoUser.id,
      documentId: documents[0].id,
      subjectId: subjects[0].id,
      title: 'Hỏi về điều kiện Cauchy-Riemann',
      context: { topic: 'Hàm giải tích', lastTopic: 'Cauchy-Riemann' },
      messages: {
        create: [
          {
            role: 'user',
            content: 'Giải thích giúp tôi điều kiện Cauchy-Riemann',
            createdAt: new Date(Date.now() - 3600000),
          },
          {
            role: 'assistant',
            content: 'Điều kiện Cauchy-Riemann là điều kiện cần và đủ để một hàm số phức f(z) = u(x,y) + iv(x,y) là hàm giải tích...\n\n**Điều kiện:**\n\\[\n\\frac{\\partial u}{\\partial x} = \\frac{\\partial v}{\\partial y}, \\quad \n\\frac{\\partial u}{\\partial y} = -\\frac{\\partial v}{\\partial x}\n\\]\n\nVí dụ: f(z) = z² = (x+iy)² = x² - y² + 2ixy\nta có u = x² - y², v = 2xy\nKiểm tra: ∂u/∂x = 2x, ∂v/∂y = 2x ✓\n∂u/∂y = -2y, -∂v/∂x = -2y ✓\n\nBạn muốn tôi giải thích thêm về ý nghĩa hình học của C-R không?',
            createdAt: new Date(Date.now() - 3550000),
            references: [{ documentId: documents[0].id, page: 12, section: '1.3', quote: 'Điều kiện Cauchy-Riemann...' }],
          },
        ],
      },
    },
  });
  console.log('✅ Created tutor session');

  console.log('\n🎉 Database seed completed successfully!');
  console.log('\n📋 Summary:');
  console.log(`   - User: ${demoUser.email} (password: password123)`);
  console.log(`   - Subjects: ${subjects.length}`);
  console.log(`   - Documents: ${documents.length}`);
  console.log(`   - Lessons: ${lessons.length}`);
  console.log(`   - Practice Questions: ${questions.length}`);
  console.log(`   - Spaced Repetition Items: ${questions.length}`);
  console.log(`   - Topics: ${topics.length}`);
  console.log(`   - Achievements: ${achievements.length}`);
  console.log(`   - Knowledge Maps: 1`);
  console.log(`   - Visualizations: 3`);
  console.log(`   - Notifications: 3`);
  console.log(`   - Tutor Sessions: 1`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });