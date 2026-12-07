import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create default user
  const passwordHash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@learnlab.io' },
    update: {},
    create: {
      email: 'demo@learnlab.io',
      name: 'Demo User',
      passwordHash,
      role: 'USER',
    },
  });

  console.log('✅ Created user:', user.email);

  // Create user preferences
  await prisma.userPreferences.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      theme: 'system',
      language: 'vi',
      learningMode: 'DEEP',
      notifications: true,
      spacedRepetition: true,
      studyReminderTime: '08:00',
      dailyGoalMinutes: 30,
      autoPlayNext: false,
      soundEnabled: true,
    },
  });

  console.log('✅ Created user preferences');

  // Create subjects
  const subject1 = await prisma.subject.upsert({
    where: { userId_code: { userId: user.id, code: 'QA' } },
    update: {},
    create: {
      userId: user.id,
      name: 'Giải tích phức',
      code: 'QA',
      description: 'Hàm biến phức, tích phân đường, chuỗi Taylor/Laurent, thặng dư Cauchy và ứng dụng.',
      color: '#8b5cf6',
      icon: 'function',
    },
  });

  const subject2 = await prisma.subject.upsert({
    where: { userId_code: { userId: user.id, code: 'QP' } },
    update: {},
    create: {
      userId: user.id,
      name: 'Vật lý lượng tử',
      code: 'QP',
      description: 'Cơ học lượng tử, phương trình Schrödinger, toán tử, giá trị kỳ vọng, xoáy lượng tử.',
      color: '#f97316',
      icon: 'atom',
    },
  });

  const subject3 = await prisma.subject.upsert({
    where: { userId_code: { userId: user.id, code: 'CA' } },
    update: {},
    create: {
      userId: user.id,
      name: 'Giải tích thực',
      code: 'CA',
      description: 'Chuỗi số, giới hạn, liên tục, vi phân, tích phân Riemann, chuỗi hàm.',
      color: '#0ea5e9',
      icon: 'calculator',
    },
  });

  console.log('✅ Created subjects');

  // Create documents
  const doc1 = await prisma.document.upsert({
    where: { id: 'doc_1' },
    update: {},
    create: {
      id: 'doc_1',
      userId: user.id,
      subjectId: subject1.id,
      title: 'Chuỗi và Thặng dư',
      originalName: 'CHUỖI VÀ THẶNG DƯ.pdf',
      filePath: '/uploads/chuoi-va-thang-du.pdf',
      fileSize: BigInt(2400000),
      mimeType: 'application/pdf',
      pageCount: 45,
      status: 'PROCESSED',
      extractedText: 'CHƯƠNG 3: CHUỖI SỐ VÀ THẶNG DƯ CAUCHY...',
    },
  });

  const doc2 = await prisma.document.upsert({
    where: { id: 'doc_2' },
    update: {},
    create: {
      id: 'doc_2',
      userId: user.id,
      subjectId: subject1.id,
      title: 'Hàm giải tích',
      originalName: 'HÀM GIẢI TÍCH.pdf',
      filePath: '/uploads/ham-giai-tich.pdf',
      fileSize: BigInt(1800000),
      mimeType: 'application/pdf',
      pageCount: 38,
      status: 'PROCESSED',
      extractedText: 'CHƯƠNG 1: HÀM SỐ PHỨC VÀ HÀM GIẢI TÍCH...',
    },
  });

  const doc3 = await prisma.document.upsert({
    where: { id: 'doc_3' },
    update: {},
    create: {
      id: 'doc_3',
      userId: user.id,
      subjectId: subject2.id,
      title: 'Tích phân hàm biến phức',
      originalName: 'TÍCH PHÂN HÀM BIẾN PHỨC.pdf',
      filePath: '/uploads/tich-phan-ham-bien-phuc.pdf',
      fileSize: BigInt(3100000),
      mimeType: 'application/pdf',
      pageCount: 52,
      status: 'PROCESSED',
      extractedText: 'CHƯƠNG 2: TÍCH PHÂN ĐƯỜNG TRÊN MẶT PHẲNG PHỨC...',
    },
  });

  const doc4 = await prisma.document.upsert({
    where: { id: 'doc_4' },
    update: {},
    create: {
      id: 'doc_4',
      userId: user.id,
      subjectId: subject2.id,
      title: 'Ứng dụng thặng dư',
      originalName: 'ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC.pdf',
      filePath: '/uploads/ung-dung-thang-du.pdf',
      fileSize: BigInt(1500000),
      mimeType: 'application/pdf',
      pageCount: 28,
      status: 'UPLOADED',
      extractedText: 'CHƯƠNG 4: ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC...',
    },
  });

  const doc5 = await prisma.document.upsert({
    where: { id: 'doc_5' },
    update: {},
    create: {
      id: 'doc_5',
      userId: user.id,
      subjectId: subject2.id,
      title: 'Cơ học lượng tử cơ bản',
      originalName: 'CO HOC LUONG TU CO BAN.pdf',
      filePath: '/uploads/co-hoc-luong-tu.pdf',
      fileSize: BigInt(4200000),
      mimeType: 'application/pdf',
      pageCount: 60,
      status: 'PROCESSING',
      extractedText: null,
    },
  });

  console.log('✅ Created documents');

  // Create lessons
  const lesson1 = await prisma.lesson.upsert({
    where: { id: 'lesson_1' },
    update: {},
    create: {
      id: 'lesson_1',
      userId: user.id,
      documentId: doc1.id,
      subjectId: subject1.id,
      title: 'Giới hạn của chuỗi số - Định nghĩa ε-N',
      objectives: [
        { id: '1', description: 'Hiểu định nghĩa ε-N của giới hạn chuỗi', bloomLevel: 'UNDERSTAND' },
        { id: '2', description: 'Áp dụng định nghĩa để chứng minh giới hạn chuỗi đơn giản', bloomLevel: 'APPLY' },
        { id: '3', description: 'Phân biệt chuỗi hội tụ và phân kỳ', bloomLevel: 'ANALYZE' },
      ],
      prerequisites: ['Chuỗi số', 'Bất đẳng thức giá trị tuyệt đối', 'Logic toán học cơ bản'],
      sections: [
        {
          id: '1',
          type: 'objectives',
          title: 'Mục tiêu học tập',
          content: 'Sau bài học này, bạn sẽ có thể:\n- Nêu được định nghĩa chính xác của giới hạn chuỗi số (ε-N)\n- Chứng minh giới hạn của các chuỗi số đơn giản\n- Nhận biết các chuỗi không hội tụ',
          order: 1,
          estimatedTime: 5,
        },
        {
          id: '2',
          type: 'prerequisites',
          title: 'Kiến thức tiên quyết',
          content: 'Trước khi học bài này, bạn cần nắm vững:\n- Khái niệm chuỗi số: aₙ = f(n) với n ∈ ℕ\n- Giá trị tuyệt đối và các bất đẳng thức cơ bản\n- Ký hiệu logic: ∀ (với mọi), ∃ (tồn tại)',
          order: 2,
          estimatedTime: 5,
        },
        {
          id: '3',
          type: 'concept',
          title: 'Khái niệm cốt lõi: Định nghĩa ε-N',
          content: 'Một chuỗi số (aₙ) có giới hạn L (ký hiệu: lim aₙ = L) khi và chỉ khi:\n\n∀ε > 0, ∃N ∈ ℕ: ∀n > N ⇒ |aₙ - L| < ε\n\n**Giải thích trực quan:**\n- ε (epsilon) đại diện cho độ chính xác mong muốn (khoảng cách cho phép từ L)\n- N là ngưỡng chỉ số: từ số hạng thứ N+1 trở đi, mọi số hạng đều nằm trong khoảng (L-ε, L+ε)\n- Điều kiện này phải đúng với **mọi** ε > 0, không chỉ một vài giá trị cụ thể',
          order: 3,
          estimatedTime: 15,
          formulas: ['|aₙ - L| < ε', '∀ε > 0, ∃N ∈ ℕ: ∀n > N'],
          visualizations: [
            {
              id: 'viz-1',
              type: 'animation',
              title: 'Minh họa ε-N',
              description: 'Hoạt ảnh minh họa khái niệm epsilon-N',
              config: { animationType: 'epsilon-n' },
            },
          ],
        },
        {
          id: '4',
          type: 'essence',
          title: 'Bản chất của định nghĩa',
          content: 'Định nghĩa ε-N cho thấy bản chất hội tụ:\n\n1. **Tính tùy ý của ε**: Dù ε nhỏ đến đâu, ta vẫn tìm được N\n2. **Sự tồn tại của N**: N phụ thuộc vào ε (ký hiệu N(ε))\n3. **Tính vĩnh viễn**: Từ N trở đi, **mọi** số hạng đều thỏa mãn\n\nĐây khác với định nghĩa limit của hàm số ở chỗ biến số rời rạc (n ∈ ℕ).',
          order: 4,
          estimatedTime: 10,
        },
        {
          id: '5',
          type: 'formulas',
          title: 'Các công thức và quy tắc quan trọng',
          content: 'Các quy tắc tính giới hạn chuỗi:\n- lim (aₙ ± bₙ) = lim aₙ ± lim bₙ\n- lim (aₙ · bₙ) = lim aₙ · lim bₙ\n- lim (aₙ / bₙ) = lim aₙ / lim bₙ (nếu lim bₙ ≠ 0)\n- Nếu aₙ ≤ bₙ và cả hai đều hội tụ thì lim aₙ ≤ lim bₙ',
          order: 5,
          estimatedTime: 10,
          formulas: [
            'lim (aₙ + bₙ) = lim aₙ + lim bₙ',
            'lim (aₙ · bₙ) = lim aₙ · lim bₙ',
            'lim (c · aₙ) = c · lim aₙ',
          ],
        },
        {
          id: '6',
          type: 'basic-example',
          title: 'Ví dụ cơ bản',
          content: '**Ví dụ 1:** Chứng minh lim (1/n) = 0\n\nCho ε > 0 tùy ý. Cần tìm N sao cho ∀n > N: |1/n - 0| < ε\n⇔ 1/n < ε ⇔ n > 1/ε\nChọn N = ⌈1/ε⌉. Khi n > N: 1/n < 1/N ≤ ε ✓\n\n**Ví dụ 2:** Chứng minh lim ((2n+1)/(3n+2)) = 2/3\n\n|(2n+1)/(3n+2) - 2/3| = |(6n+3-6n-4)/(3(3n+2))| = 1/(3(3n+2)) < 1/9n\nCho ε > 0, chọn N = ⌈1/(9ε)⌉. Khi n > N: 1/(9n) < ε ✓',
          order: 6,
          estimatedTime: 15,
        },
        {
          id: '7',
          type: 'application-example',
          title: 'Ví dụ ứng dụng',
          content: '**Bài tập:** Xét hội tụ của chuỗi aₙ = (n² + 3n + 1)/(2n² - n + 5)\n\n**Giải:**\nChia tử và mẫu cho n²:\naₙ = (1 + 3/n + 1/n²) / (2 - 1/n + 5/n²)\nKhi n → ∞: 3/n, 1/n², 1/n, 5/n² → 0\nVậy lim aₙ = 1/2\n\n**Chứng minh chính thức bằng ε-N:**\n|aₙ - 1/2| = |(n²+3n+1)/(2n²-n+5) - 1/2| = |(2n²+6n+2 - 2n²+n-5)/(2(2n²-n+5))| = |7n-3|/(2(2n²-n+5)) < 7n/(4n²) = 7/(4n)\nCho ε > 0, chọn N > 7/(4ε). Khi n > N: 7/(4n) < ε ✓',
          order: 7,
          estimatedTime: 15,
        },
        {
          id: '8',
          type: 'common-mistakes',
          title: 'Lỗi thường gặp',
          content: '1. **Chọn N không phụ thuộc vào ε**: N phải là hàm của ε, không phải hằng số\n2. **Chỉ kiểm tra một vài giá trị ε**: Phải đúng với **mọi** ε > 0\n3. **Nhầm lẫn N và n**: N là ngưỡng, n là chỉ số biến đổi\n4. **Quên giá trị tuyệt đối**: |aₙ - L| < ε khác aₙ - L < ε',
          order: 8,
          estimatedTime: 5,
        },
        {
          id: '9',
          type: 'summary',
          title: 'Tóm tắt',
          content: '- Giới hạn chuỗi được định nghĩa chính xác bằng ngôn ngữ ε-N\n- ε đại diện cho độ chính xác, N là ngưỡng chỉ số\n- Để chứng minh lim aₙ = L: ∀ε > 0, tìm N(ε) sao cho ∀n > N: |aₙ - L| < ε\n- Các quy tắc đại số giới hạn cho phép tính toán nhanh mà không cần ε-N mỗi lần',
          order: 9,
          estimatedTime: 5,
        },
      ],
      mode: 'DEEP',
      estimatedTime: 85,
    },
  });

  const lesson2 = await prisma.lesson.upsert({
    where: { id: 'lesson_2' },
    update: {},
    create: {
      id: 'lesson_2',
      userId: user.id,
      documentId: doc2.id,
      subjectId: subject1.id,
      title: 'Điều kiện Cauchy-Riemann',
      objectives: [
        { id: '1', description: 'Hiểu điều kiện cần và đủ cho hàm giải tích', bloomLevel: 'UNDERSTAND' },
        { id: '2', description: 'Áp dụng Cauchy-Riemann để kiểm tra hàm giải tích', bloomLevel: 'APPLY' },
        { id: '3', description: 'Hiểu ý nghĩa hình học của Cauchy-Riemann', bloomLevel: 'ANALYZE' },
      ],
      prerequisites: ['Số phức', 'Đạo hàm riêng', 'Hàm giải tích cơ bản'],
      sections: [
        {
          id: '1',
          type: 'objectives',
          title: 'Mục tiêu học tập',
          content: 'Sau bài học này, bạn sẽ có thể:\n- Nêu và chứng minh điều kiện Cauchy-Riemann\n- Kiểm tra xem một hàm có giải tích hay không\n- Hiểu ý nghĩa hình học: bảo toàn góc và tỷ lệ',
          order: 1,
          estimatedTime: 5,
        },
        {
          id: '2',
          type: 'prerequisites',
          title: 'Kiến thức tiên quyết',
          content: '- Hàm số phức: f(z) = u(x,y) + iv(x,y)\n- Đạo hàm riêng: ∂u/∂x, ∂u/∂y, ∂v/∂x, ∂v/∂y\n- Định nghĩa hàm giải tích (holomorphic)',
          order: 2,
          estimatedTime: 5,
        },
        {
          id: '3',
          type: 'concept',
          title: 'Điều kiện Cauchy-Riemann',
          content: 'Hàm f(z) = u(x,y) + iv(x,y) giải tích tại z₀ ⇔\n\n∂u/∂x = ∂v/∂y  và  ∂u/∂y = -∂v/∂x\n\ntại (x₀, y₀) tương ứng với z₀.\n\nĐây là điều kiện **cần và đủ** (khi u, v có đạo hàm riêng liên tục).',
          order: 3,
          estimatedTime: 15,
          formulas: ['∂u/∂x = ∂v/∂y', '∂u/∂y = -∂v/∂x'],
          visualizations: [
            {
              id: 'viz-2',
              type: 'diagram2d',
              title: 'Biểu diễn hình học Cauchy-Riemann',
              description: 'Minh họa bảo toàn góc dưới ánh xạ giải tích',
              config: { diagramType: 'cauchy-riemann' },
            },
          ],
        },
        {
          id: '4',
          type: 'basic-example',
          title: 'Ví dụ: f(z) = z²',
          content: 'f(z) = z² = (x+iy)² = x² - y² + 2ixy\n\nu = x² - y², v = 2xy\n\n∂u/∂x = 2x, ∂v/∂y = 2x ✓\n∂u/∂y = -2y, -∂v/∂x = -2y ✓\n\nCả hai điều kiện thỏa mãn → f giải tích trên toàn mặt phẳng phức.',
          order: 4,
          estimatedTime: 10,
        },
        {
          id: '5',
          type: 'application-example',
          title: 'Ví dụ: f(z) = z̄ (hàm liên hợp)',
          content: 'f(z) = z̄ = x - iy\n\nu = x, v = -y\n\n∂u/∂x = 1, ∂v/∂y = -1 ✗ (không bằng nhau)\n\nKhông thỏa Cauchy-Riemann → f **không** giải tích ở bất kỳ đâu.',
          order: 5,
          estimatedTime: 10,
        },
        {
          id: '6',
          type: 'summary',
          title: 'Tóm tắt',
          content: '- Cauchy-Riemann: ∂u/∂x = ∂v/∂y, ∂u/∂y = -∂v/∂x\n- Cần và đủ cho hàm giải tích (với điều kiện liên tục)\n- Ý nghĩa hình học: ánh xạ bảo toàn góc (conformal)\n- f(z) = z̄ không giải tích vì không thỏa Cauchy-Riemann',
          order: 6,
          estimatedTime: 5,
        },
      ],
      mode: 'DEEP',
      estimatedTime: 50,
    },
  });

  const lesson3 = await prisma.lesson.upsert({
    where: { id: 'lesson_3' },
    update: {},
    create: {
      id: 'lesson_3',
      userId: user.id,
      documentId: doc3.id,
      subjectId: subject2.id,
      title: 'Tích phân đường và định lý Cauchy',
      objectives: [
        { id: '1', description: 'Hiểu khái niệm tích phân đường trên mặt phẳng phức', bloomLevel: 'UNDERSTAND' },
        { id: '2', description: 'Áp dụng định lý Cauchy và công thức tích phân Cauchy', bloomLevel: 'APPLY' },
        { id: '3', description: 'Tính tích phân đường bằng định lý thặng dư', bloomLevel: 'APPLY' },
      ],
      prerequisites: ['Hàm giải tích', 'Đường cong trong mặt phẳng phức', 'Chuỗi Taylor/Laurent'],
      sections: [
        {
          id: '1',
          type: 'objectives',
          title: 'Mục tiêu học tập',
          content: 'Sau bài học này, bạn sẽ có thể:\n- Định nghĩa và tính tích phân đường ∫_γ f(z) dz\n- Áp dụng định lý Cauchy: ∫_γ f = 0 với f giải tích\n- Sử dụng công thức tích phân Cauchy tính đạo hàm\n- Tính thặng dư và áp dụng định lý thặng dư Cauchy',
          order: 1,
          estimatedTime: 5,
        },
        {
          id: '2',
          type: 'prerequisites',
          title: 'Kiến thức tiên quyết',
          content: '- Đường cong tham số: γ(t) = x(t) + iy(t)\n- Hàm giải tích và nguyên hàm\n- Chuỗi Laurent và thặng dư a₋₁',
          order: 2,
          estimatedTime: 5,
        },
        {
          id: '3',
          type: 'concept',
          title: 'Tích phân đường',
          content: `Đường cong γ: [a,b] → ℂ, γ(t) = x(t) + iy(t), liên tục theo từng đoạn.

Tích phân đường: ∫_γ f(z) dz = ∫_a^b f(γ(t)) γ\'(t) dt

Tính chất:
- Tuyến tính: ∫_γ (af + bg) = a∫_γ f + b∫_γ g
- Đảo chiều: ∫_{-γ} f = -∫_γ f
- Ước lượng ML: |∫_γ f| ≤ M·L (M = max|f|, L = độ dài γ)`,
          order: 3,
          estimatedTime: 15,
          formulas: ['∫_γ f(z) dz = ∫_a^b f(γ(t)) γ\'(t) dt', '|∫_γ f| ≤ M·L'],
        },
        {
          id: '4',
          type: 'essence',
          title: 'Định lý Cauchy',
          content: 'Nếu f giải tích trên miền đơn liên D và γ là đường kín trong D:\n\n∫_γ f(z) dz = 0\n\nHệ quả: Tích phân không phụ thuộc đường nếu f có nguyên hàm trên D.\n\nĐây là định lý cốt lõi - mọi kết quả sau đều xuất phát từ đây.',
          order: 4,
          estimatedTime: 10,
          formulas: ['∫_γ f(z) dz = 0 (f giải tích, γ kín trong miền đơn liên)'],
        },
        {
          id: '5',
          type: 'formulas',
          title: 'Công thức tích phân Cauchy',
          content: 'Nếu f giải tích trên D chứa đường kín γ và điểm a bên trong γ:\n\nf(a) = 1/(2πi) ∫_γ f(z)/(z-a) dz\n\nĐạo hàm bậc n: f^{(n)}(a) = n!/(2πi) ∫_γ f(z)/(z-a)^{n+1} dz',
          order: 5,
          estimatedTime: 10,
          formulas: [
            'f(a) = 1/(2πi) ∫_γ f(z)/(z-a) dz',
            'f^{(n)}(a) = n!/(2πi) ∫_γ f(z)/(z-a)^{n+1} dz',
          ],
        },
        {
          id: '6',
          type: 'basic-example',
          title: 'Ví dụ: Tính ∫_{|z|=1} e^z/z dz',
          content: 'f(z) = e^z (giải tích toàn mặt phẳng)\nγ: đường tròn đơn vị |z|=1, a = 0 nằm trong γ\n\nÁp dụng công thức Cauchy: f(0) = 1/(2πi) ∫_γ e^z/z dz\n\ne⁰ = 1 = 1/(2πi) ∫_γ e^z/z dz\n\nVậy ∫_γ e^z/z dz = 2πi',
          order: 6,
          estimatedTime: 10,
        },
        {
          id: '7',
          type: 'application-example',
          title: 'Định lý thặng dư Cauchy',
          content: 'Nếu f meromorphic trên D với các cực z₁,...,zₙ bên trong γ:\n\n∫_γ f(z) dz = 2πi Σ_{k=1}^n Res(f, z_k)\n\nTính thặng dư:\n- Cực bậc 1 tại z₀: Res(f, z₀) = lim_{z→z₀} (z-z₀)f(z)\n- Cực bậc m tại z₀: Res(f, z₀) = 1/(m-1)! lim_{z→z₀} d^{m-1}/dz^{m-1}[(z-z₀)^m f(z)]',
          order: 7,
          estimatedTime: 15,
          formulas: [
            '∫_γ f(z) dz = 2πi Σ Res(f, z_k)',
            'Res(f, z₀) = lim_{z→z₀} (z-z₀)f(z) (cực bậc 1)',
          ],
        },
        {
          id: '8',
          type: 'application-example',
          title: 'Ứng dụng: Tích phân thực ∫_{-∞}^{∞} dx/(x²+1)',
          content: 'f(z) = 1/(z²+1), cực tại z = ±i (cả hai bậc 1)\nXét nửa đường tròn trên bán kính R → ∞\nChỉ cực z = i nằm trong miền.\n\nRes(f, i) = lim_{z→i} (z-i)/(z²+1) = 1/(2i) = -i/2\n\n∫_{-∞}^{∞} dx/(x²+1) = 2πi × (-i/2) = π',
          order: 8,
          estimatedTime: 15,
        },
        {
          id: '9',
          type: 'summary',
          title: 'Tóm tắt',
          content: '- Tích phân đường: ∫_γ f(z) dz = ∫_a^b f(γ(t)) γ\'(t) dt\n- Định lý Cauchy: f giải tích, γ kín → tích phân = 0\n- Công thức Cauchy: f(a) = 1/(2πi) ∫ f(z)/(z-a) dz\n- Định lý thặng dư: ∫_γ f = 2πi Σ Res(f, z_k)\n- Ứng dụng tính tích phân thực phức tạp',
          order: 9,
          estimatedTime: 5,
        },
      ],
      mode: 'DEEP',
      estimatedTime: 90,
    },
  });

  console.log('✅ Created lessons');

  // Create progress data
  await prisma.progressData.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      totalStudyTime: 7200, // 2 hours
      sessionsCount: 12,
      averageScore: 85.5,
      streakDays: 5,
      lastStudyDate: new Date(),
      strengths: ['Giải tích phức', 'Chuỗi số'],
      weaknesses: ['Vật lý lượng tử'],
    },
  });

  // Create topic progress
  await prisma.topicProgress.upsert({
    where: { progressId_topicId: { progressId: (await prisma.progressData.findUnique({ where: { userId: user.id } }))!.id, topicId: 'topic_1' } },
    update: {},
    create: {
      progressId: (await prisma.progressData.findUnique({ where: { userId: user.id } }))!.id,
      topicId: 'topic_1',
      topicTitle: 'Chuỗi số và giới hạn ε-N',
      status: 'MASTERED',
      masteryLevel: 90,
      timeSpent: 3600,
      questionsAttempted: 20,
      questionsCorrect: 18,
      lastReviewed: new Date(),
      nextReviewDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      reviewCount: 3,
    },
  });

  console.log('✅ Created progress data');

  // Create achievements
  await prisma.achievement.createMany({
    data: [
      {
        userId: user.id,
        type: 'STREAK',
        title: 'Người học chăm chỉ',
        description: 'Học liên tục 7 ngày liên tiếp',
        icon: '🔥',
        metadata: { streakDays: 7 },
      },
      {
        userId: user.id,
        type: 'COMPLETION',
        title: 'Hoàn thành bài học đầu tiên',
        description: 'Đã hoàn thành bài học "Giới hạn của chuỗi số - Định nghĩa ε-N"',
        icon: '✅',
        metadata: { lessonId: 'lesson_1' },
      },
      {
        userId: user.id,
        type: 'MASTERY',
        title: 'Thành thạo Chuỗi số',
        description: 'Đạt mức độ thành thạo 90% chủ đề Chuỗi số và giới hạn',
        icon: '🏆',
        metadata: { topicId: 'topic_1', masteryLevel: 90 },
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created achievements');

  // Create tutor session
  await prisma.tutorSession.upsert({
    where: { id: 'tutor_1' },
    update: {},
    create: {
      id: 'tutor_1',
      userId: user.id,
      subjectId: subject1.id,
      title: 'Hỏi về định nghĩa ε-N',
      context: { currentTopic: 'Giới hạn chuỗi số', currentLesson: 'lesson_1' },
      messages: {
        create: [
          {
            id: 'msg_1',
            role: 'assistant',
            content: 'Chào bạn! Tôi là AI Tutor của LearnLab. Tôi có thể giúp bạn:\n- Giải thích các khái niệm từ tài liệu\n- Phân tích công thức và chứng minh\n- Giải bài tập từng bước\n- Kiểm tra mức độ hiểu bài\n- Gợi ý kiến thức cần ôn tập\n\nBạn muốn hỏi về chủ đề nào hôm nay?',
            references: [{ documentId: 'doc_1', page: 12, section: '3.1', quote: 'Định nghĩa ε-N...' }],
          },
        ],
      },
    },
  });

  console.log('✅ Created tutor session');

  // Create visualizations
  await prisma.visualization.createMany({
    data: [
      {
        id: 'viz_1',
        userId: user.id,
        documentId: doc1.id,
        lessonId: lesson1.id,
        type: 'ANIMATION',
        title: 'Định nghĩa ε-N của giới hạn',
        description: 'Mô phỏng tương tác minh họa định nghĩa epsilon-N cho giới hạn chuỗi số',
        config: { animationType: 'epsilon-n', showGrid: true, showEpsilonBand: true, showNMarker: true },
        data: { sequenceFormula: '1/n', limit: 0, epsilon: 0.1 },
        component: 'EpsilonNDemo',
        complexity: 'MEDIUM',
        estimatedTime: 120,
        status: 'READY',
      },
      {
        id: 'viz_2',
        userId: user.id,
        documentId: doc2.id,
        lessonId: lesson2.id,
        type: 'DIAGRAM_2D',
        title: 'Điều kiện Cauchy-Riemann',
        description: 'Biểu diễn hình học điều kiện Cauchy-Riemann trên mặt phẳng phức',
        config: { diagramType: 'cauchy-riemann', showGrid: true, showMapping: true },
        data: { function: 'z^2', u: 'x^2 - y^2', v: '2xy' },
        component: 'CauchyRiemannDiagram',
        complexity: 'SIMPLE',
        estimatedTime: 60,
        status: 'READY',
      },
      {
        id: 'viz_3',
        userId: user.id,
        documentId: doc3.id,
        lessonId: lesson3.id,
        type: 'SIMULATION',
        title: 'Tích phân đường trên mặt phẳng phức',
        description: 'Mô phỏng tích phân đường với các đường cong tham số khác nhau',
        config: { simulationType: 'path-integral', showPath: true, showVectorField: true },
        data: { function: '1/(z^2+1)', path: 'unit-circle', poles: ['i', '-i'] },
        component: 'PathIntegralSimulator',
        complexity: 'COMPLEX',
        estimatedTime: 180,
        status: 'READY',
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created visualizations');

  // Create practice questions
  await prisma.practiceQuestion.createMany({
    data: [
      {
        id: 'pq_1',
        userId: user.id,
        documentId: doc1.id,
        lessonId: lesson1.id,
        type: 'CALCULATION',
        difficulty: 'UNDERSTANDING',
        bloomLevel: 'APPLY',
        question: 'Chứng minh bằng định nghĩa ε-N rằng lim_{n→∞} (1/n) = 0',
        options: undefined,
        correctAnswer: 'Cho ε > 0 tùy ý. Chọn N = ⌈1/ε⌉. Khi n > N: |1/n - 0| = 1/n < 1/N ≤ ε ✓',
        explanation: 'Áp dụng trực tiếp định nghĩa: ∀ε > 0, ∃N ∈ ℕ: n > N ⇒ |aₙ - L| < ε',
        reasoning: 'Với aₙ = 1/n, L = 0. Cần tìm N sao cho 1/n < ε. Chọn N = ⌈1/ε⌉.',
        whyCorrect: 'Đây là chứng minh chuẩn theo định nghĩa ε-N.',
        whyIncorrect: '{}',
        relatedConcepts: ['Giới hạn chuỗi', 'Định nghĩa ε-N'],
        pageRef: 12,
        sectionRef: '3.1',
        isExtended: false,
        tags: ['epsilon-n', 'chuỗi-số', 'chứng-minh'],
      },
      {
        id: 'pq_2',
        userId: user.id,
        documentId: doc2.id,
        lessonId: lesson2.id,
        type: 'MULTIPLE_CHOICE',
        difficulty: 'APPLICATION',
        bloomLevel: 'APPLY',
        question: 'Hàm nào sau đây thỏa mãn điều kiện Cauchy-Riemann trên toàn mặt phẳng phức?',
        options: [
          { value: 'A', label: 'A. f(z) = z̄ (hàm liên hợp)' },
          { value: 'B', label: 'B. f(z) = |z|²' },
          { value: 'C', label: 'C. f(z) = z²' },
          { value: 'D', label: 'D. f(z) = Re(z)' },
        ],
        correctAnswer: 'C',
        explanation: 'f(z) = z² = (x+iy)² = x² - y² + 2ixy. u = x² - y², v = 2xy. ∂u/∂x = 2x = ∂v/∂y, ∂u/∂y = -2y = -∂v/∂x ✓',
        reasoning: 'Kiểm tra từng hàm: z̄ không thỏa, |z|² không thỏa, z² thỏa, Re(z) không thỏa.',
        whyCorrect: 'Chỉ có f(z) = z² là hàm giải tích trên toàn mặt phẳng phức.',
        whyIncorrect: '{"A": "z̄: ∂u/∂x=1, ∂v/∂y=-1, không bằng nhau", "B": "|z|²=x²+y²: v=0, ∂v/∂y=0≠∂u/∂x=2x", "D": "Re(z)=x: u=x, v=0, ∂u/∂x=1≠∂v/∂y=0"}',
        relatedConcepts: ['Cauchy-Riemann', 'Hàm giải tích'],
        pageRef: 8,
        sectionRef: '1.3',
        isExtended: false,
        tags: ['cauchy-riemann', 'hàm-giải-tích', 'trắc-nghiệm'],
      },
      {
        id: 'pq_3',
        userId: user.id,
        documentId: doc3.id,
        lessonId: lesson3.id,
        type: 'CALCULATION',
        difficulty: 'ADVANCED',
        bloomLevel: 'APPLY',
        question: 'Tính tích phân ∫_{|z|=2} (e^z)/(z²-1) dz',
        options: undefined,
        correctAnswer: '2πi (e - e⁻¹)',
        explanation: 'f(z) = e^z/(z²-1) có cực đơn tại z=1, z=-1. Cả hai nằm trong |z|=2.\nRes(f, 1) = e/(2), Res(f, -1) = -e⁻¹/(2).\nTổng thặng dư = (e - e⁻¹)/2.\nKết quả = 2πi × (e - e⁻¹)/2 = πi(e - e⁻¹).',
        reasoning: 'Áp dụng định lý thặng dư Cauchy với hai cực đơn nằm trong đường tích phân.',
        whyCorrect: 'Tính đúng thặng dư tại cả hai cực và áp dụng định lý thặng dư.',
        whyIncorrect: '{}',
        relatedConcepts: ['Tích phân đường', 'Thặng dư Cauchy', 'Định lý Cauchy'],
        pageRef: 25,
        sectionRef: '2.4',
        isExtended: true,
        tags: ['tích-phân-đường', 'thặng-dư', 'tính-toán'],
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created practice questions');

  // Create spaced repetition items
  await prisma.spacedRepetitionItem.createMany({
    data: [
      {
        userId: user.id,
        questionId: 'pq_1',
        interval: 3,
        easeFactor: 2.5,
        repetitions: 2,
        nextReview: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        lastReview: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        status: 'REVIEW',
      },
      {
        userId: user.id,
        questionId: 'pq_2',
        interval: 7,
        easeFactor: 2.7,
        repetitions: 3,
        nextReview: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        lastReview: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        status: 'REVIEW',
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created spaced repetition items');

  // Create notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        type: 'ACHIEVEMENT',
        title: 'Achievement mới: Người học chăm chỉ',
        message: 'Bạn đã học liên tục 7 ngày! 🎉',
        read: false,
        actionUrl: '/dashboard/progress',
      },
      {
        userId: user.id,
        type: 'REVIEW_DUE',
        title: 'Có thẻ ôn tập đến hạn',
        message: 'Bạn có 2 thẻ ôn tập cần xem lại hôm nay.',
        read: false,
        actionUrl: '/dashboard/practice?mode=spaced-repetition',
      },
      {
        userId: user.id,
        type: 'STUDY_REMINDER',
        title: 'Đã đến giờ học!',
        message: 'Đã 8h sáng - hãy bắt đầu phiên học tập 30 phút hôm nay.',
        read: true,
        actionUrl: '/dashboard/learning',
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Created notifications');

  // Create knowledge map
  await prisma.knowledgeMap.upsert({
    where: { id: 'km_1' },
    update: {},
    create: {
      id: 'km_1',
      userId: user.id,
      documentId: doc1.id,
      subjectId: subject1.id,
      title: 'Bản đồ tri thức: Chuỗi và Thặng dư',
      nodes: [
        { id: 'node_1', label: 'Chuỗi số', type: 'concept', x: 100, y: 100 },
        { id: 'node_2', label: 'Giới hạn ε-N', type: 'definition', x: 300, y: 100 },
        { id: 'node_3', label: 'Tiêu chuẩn Cauchy', type: 'theorem', x: 500, y: 100 },
        { id: 'node_4', label: 'Chuỗi Taylor/Laurent', type: 'concept', x: 300, y: 300 },
        { id: 'node_5', label: 'Thặng dư Cauchy', type: 'definition', x: 500, y: 300 },
        { id: 'node_6', label: 'Định lý thặng dư', type: 'theorem', x: 700, y: 300 },
      ],
      edges: [
        { id: 'edge_1', source: 'node_1', target: 'node_2', label: 'có' },
        { id: 'edge_2', source: 'node_1', target: 'node_3', label: 'thỏa mãn' },
        { id: 'edge_3', source: 'node_4', target: 'node_5', label: 'hệ số a₋₁' },
        { id: 'edge_4', source: 'node_5', target: 'node_6', label: 'ứng dụng' },
      ],
      layout: 'hierarchical',
    },
  });

  console.log('✅ Created knowledge map');

  console.log('🎉 Database seed completed successfully!');
  console.log('📧 Demo user: demo@learnlab.io');
  console.log('🔑 Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });