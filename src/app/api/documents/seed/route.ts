import { NextResponse } from 'next/server';
import { vectorStore } from '@/lib/vector-store';
import { getAuthenticatedUserId } from '@/lib/auth-helpers';

/**
 * Seed the vector store with mock PDF content for development
 * This simulates processing the PDF files in the project root
 */

const MOCK_CONTENTS: Record<string, { title: string; subject: string; content: string }> = {
  'HÀM GIẢI TÍCH.pdf': {
    title: 'Hàm giải tích',
    subject: 'Giải tích phức',
    content: `
CHƯƠNG 1: HÀM SỐ PHỨC VÀ HÀM GIẢI TÍCH

1.1. Số phức và mặt phẳng phức
Số phức z = x + iy với x, y ∈ ℝ. Mô đun |z| = √(x² + y²), góc arg(z).
Dạng lượng giác: z = r(cos θ + i sin θ) = r·e^{iθ}.

1.2. Hàm số phức
Hàm f: ℂ → ℂ, f(z) = u(x,y) + iv(x,y) với u, v: ℝ² → ℝ.

1.3. Hàm giải tích (Holomorphic)
Hàm f được gọi là giải tích tại z₀ nếu tồn tại đạo hàm phức:
f'(z₀) = lim_{h→0} (f(z₀+h) - f(z₀))/h
trong đó h ∈ ℂ tiến tới 0 theo mọi hướng.

Điều kiện Cauchy-Riemann (cần và đủ cho f giải tích):
∂u/∂x = ∂v/∂y  và  ∂u/∂y = -∂v/∂x

Ví dụ: f(z) = z² = (x+iy)² = x² - y² + 2ixy
u = x² - y², v = 2xy
∂u/∂x = 2x, ∂v/∂y = 2x ✓
∂u/∂y = -2y, -∂v/∂x = -2y ✓

1.4. Hàm mũ, lượng giác, logarithm phức
e^z = e^x(cos y + i sin y)
sin z = (e^{iz} - e^{-iz})/(2i)
cos z = (e^{iz} + e^{-iz})/2
Log z = ln|z| + i arg(z) (nhánh chính: -π < arg ≤ π)

1.5. Chuỗi Taylor và Laurent
Nếu f giải tích trên D(z₀, R): f(z) = Σ_{n=0}^{∞} a_n (z-z₀)ⁿ
với a_n = f^{(n)}(z₀)/n!

Nếu f có điểm kỳ dị đơn lập tại z₀: chuỗi Laurent
f(z) = Σ_{n=-∞}^{∞} a_n (z-z₀)ⁿ
Hệ số a_{-1} gọi là thặng dư (residue) của f tại z₀.
    `,
  },
  'TÍCH PHÂN HÀM BIẾN PHỨC.pdf': {
    title: 'Tích phân hàm biến phức',
    subject: 'Vật lý lượng tử',
    content: `
CHƯƠNG 2: TÍCH PHÂN ĐƯỜNG TRÊN MẶT PHẲNG PHỨC

2.1. Đường cong và tích phân đường
Đường cong γ: [a,b] → ℂ, γ(t) = x(t) + iy(t), liên tục theo từng đoạn.
Tích phân đường: ∫_γ f(z) dz = ∫_a^b f(γ(t)) γ'(t) dt

Tính chất:
- Tuyến tính: ∫_γ (af + bg) = a∫_γ f + b∫_γ g
- Đảo chiều: ∫_{-γ} f = -∫_γ f
- Ước lượng ML: |∫_γ f| ≤ M·L (M = max|f|, L = độ dài γ)

2.2. Định lý Cauchy (định lý cơ bản)
Nếu f giải tích trên miền đơn liên D và γ là đường kín trong D:
∫_γ f(z) dz = 0

Hệ quả: Tích phân không phụ thuộc đường nếu f có nguyên hàm trên D.

2.3. Công thức tích phân Cauchy
Nếu f giải tích trên D chứa đường kín γ và điểm a bên trong γ:
f(a) = 1/(2πi) ∫_γ f(z)/(z-a) dz

Đạo hàm bậc n: f^{(n)}(a) = n!/(2πi) ∫_γ f(z)/(z-a)^{n+1} dz

2.4. Định lý thặng dư Cauchy
Nếu f meromorphic trên D với các cực z₁,...,zₙ bên trong γ:
∫_γ f(z) dz = 2πi Σ_{k=1}^n Res(f, z_k)

Tính thặng dư:
- Cực bậc 1 tại z₀: Res(f, z₀) = lim_{z→z₀} (z-z₀)f(z)
- Cực bậc m tại z₀: Res(f, z₀) = 1/(m-1)! lim_{z→z₀} d^{m-1}/dz^{m-1}[(z-z₀)^m f(z)]

2.5. Ứng dụng tính tích phân thực
∫_{-∞}^{∞} f(x) dx với f(x) = P(x)/Q(x), deg Q ≥ deg P + 2:
Khai thác nửa mặt phẳng trên, tính thặng dư tại các cực trên trục thực.

Ví dụ: ∫_{-∞}^{∞} dx/(x²+1) = π
f(z) = 1/(z²+1), cực tại z = i (bậc 1)
Res(f, i) = 1/(2i) = -i/2
∫ = 2πi × (-i/2) = π
    `,
  },
  'CHUỖI VÀ THẶNG DƯ.pdf': {
    title: 'Chuỗi và Thặng dư',
    subject: 'Giải tích phức',
    content: `
CHƯƠNG 3: CHUỖI SỐ VÀ THẶNG DƯ CAUCHY

3.1. Chuỗi số và giới hạn
Chuỗi (a_n): ℕ → ℝ (hoặc ℂ). Giới hạn L: ∀ε>0, ∃N: n>N ⇒ |a_n-L|<ε

Tiêu chuẩn Cauchy: (a_n) hội tụ ⇔ ∀ε>0, ∃N: m,n>N ⇒ |a_m-a_n|<ε

3.2. Chuỗi hàm và hội tụ đều
Chuỗi f_n: D → ℂ. Hội tụ đều trên D nếu ∀ε>0, ∃N: n>N ⇒ |f_n(z)-f(z)|<ε ∀z∈D.

Định lý Weierstrass: Nếu f_n giải tích, hội tụ đều trên mọi tập compact ⊂ D, thì f giải tích và f' = lim f_n'.

3.3. Chuỗi Taylor
Nếu f giải tích trên D(z₀, R): f(z) = Σ_{n=0}^{∞} a_n (z-z₀)ⁿ
Bán kính hội tụ: R = 1/limsup |a_n|^{1/n}

3.4. Chuỗi Laurent
Nếu f giải tích trên vết nhị 0 < |z-z₀| < R:
f(z) = Σ_{n=-∞}^{∞} a_n (z-z₀)ⁿ
a_n = 1/(2πi) ∮_C f(z)/(z-z₀)^{n+1} dz

Phân loại điểm kỳ dị:
- Khử được: a_n = 0 ∀n<0
- Cực bậc m: a_{-m}≠0, a_n=0 ∀n<-m
- Bản chất: vô số a_n≠0 với n<0

3.5. Thặng dư Cauchy
Thặng dư tại cực đơn lập z₀: Res(f, z₀) = a_{-1} trong chuỗi Laurent.

Tính thặng dư thực hành:
f(z) = g(z)/h(z), h(z₀)=0, h'(z₀)≠0, g(z₀)≠0 ⇒ Res = g(z₀)/h'(z₀)

3.6. Định lý thặng dư và ứng dụng
∫_γ f(z) dz = 2πi Σ Res(f, z_k)

Ứng dụng tích phân thực:
∫_0^{2π} R(cos θ, sin θ) dθ → z = e^{iθ}, dz = iz dθ
cos θ = (z+1/z)/2, sin θ = (z-1/z)/(2i)
    `,
  },
  'ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC.pdf': {
    title: 'Ứng dụng thặng dư tính tích phân thực',
    subject: 'Vật lý lượng tử',
    content: `
CHƯƠNG 4: ỨNG DỤNG THẶNG DƯ TÍNH TÍCH PHÂN THỰC

4.1. Tích phân hữu tỷ hàm cos, sin
I = ∫_0^{2π} R(cos θ, sin θ) dθ
Thay z = e^{iθ}: cos θ = (z+z^{-1})/2, sin θ = (z-z^{-1})/(2i), dθ = dz/(iz)
→ Tích phân đường trên đường tròn đơn vị |z|=1.

4.2. Tích phân hữu tỷ trên (-∞, ∞)
I = ∫_{-∞}^{∞} P(x)/Q(x) dx, deg Q ≥ deg P + 2
Xét nửa đường tròn bán kính R → ∞ trên mặt phẳng phức.
Nếu Q không có nghiệm thực: I = 2πi Σ Res(f, z_k) (cực trên nửa mặt phẳng trên).

Ví dụ: ∫_{-∞}^{∞} dx/(x⁴+1) = π/√2

4.3. Tích phân có hàm lượng giác
I = ∫_{-∞}^{∞} f(x) cos(ax) dx hoặc ∫_{-∞}^{∞} f(x) sin(ax) dx
Xét f(z)e^{iaz}, tích phân trên nửa đường tròn trên (a>0).
Phần thực/ảo cho kết quả.

4.4. Tích phân dạng ∫_0^{∞} x^{α-1} R(x) dx (0<α<1)
Dùng đường cong keyhole (khoá): tránh cắt nhánh của z^{α-1}.
Kết quả liên quan đến thặng dư và hàm Gamma.

4.5. Tích phân chủ giá trị Cauchy
PV ∫_{-∞}^{∞} f(x)/(x-x₀) dx = πi Res(f, x₀) + 2πi Σ Res(f, z_k) (cực trên)

4.6. Ứng dụng vật lý
- Biến đổi Fourier: F(ω) = ∫_{-∞}^{∞} f(t)e^{-iωt} dt
- Biến đổi Laplace: L(s) = ∫_0^{∞} f(t)e^{-st} dt
- Lan truyền sóng, khuếch tán, điện từ học
    `,
  },
};

function generateMockEmbedding(text: string, dimensions: number = 384): number[] {
  const embedding = new Array(dimensions).fill(0);
  const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const charCodes = text.split('').map(c => c.charCodeAt(0));

  for (let i = 0; i < dimensions; i++) {
    let val = 0;
    for (const word of words.slice(0, 10)) {
      val += simpleHash(word + i) / 1e9;
    }
    for (const code of charCodes.slice(0, 20)) {
      val += Math.sin(code * (i + 1)) * 0.1;
    }
    val += (simpleHash(text + i) % 1000) / 10000;
    embedding[i] = val;
  }

  const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
  return norm > 0 ? embedding.map(v => v / norm) : embedding;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function chunkText(text: string, documentId: string, metadata: any = {}): any[] {
  const chunkSize = 500;
  const overlap = 100;
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const chunks: any[] = [];
  let currentChunk = '';
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length > chunkSize && currentChunk.length > 0) {
      const chunk = {
        id: `${documentId}_chunk_${chunkIndex++}`,
        documentId,
        content: currentChunk.trim(),
        embedding: generateMockEmbedding(currentChunk),
        metadata,
      };
      chunks.push(chunk);
      const words = currentChunk.split(/\s+/);
      const overlapWords = words.slice(-Math.floor(overlap / 5));
      currentChunk = overlapWords.join(' ') + ' ' + paragraph;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    }
  }

  if (currentChunk.trim().length > 0) {
    const chunk = {
      id: `${documentId}_chunk_${chunkIndex}`,
      documentId,
      content: currentChunk.trim(),
      embedding: generateMockEmbedding(currentChunk),
      metadata,
    };
    chunks.push(chunk);
  }

  return chunks;
}

export async function POST() {
  try {
    // Get authenticated user ID
    let userId: string;
    try {
      userId = await getAuthenticatedUserId();
    } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Clear existing data
    vectorStore.clear();

    let totalChunks = 0;

    for (const [filename, data] of Object.entries(MOCK_CONTENTS)) {
      const documentId = `doc_${filename.replace('.pdf', '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

      const chunks = chunkText(data.content, documentId, {
        title: data.title,
        subject: data.subject,
        filename,
        type: 'text',
      });

      vectorStore.addChunks(chunks);
      totalChunks += chunks.length;
    }

    return NextResponse.json({
      success: true,
      message: `Seeded vector store with ${Object.keys(MOCK_CONTENTS).length} documents, ${totalChunks} chunks`,
      documents: Object.keys(MOCK_CONTENTS).length,
      chunks: totalChunks,
      documentIds: vectorStore.getDocumentIds(),
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { error: 'Seeding failed', details: error instanceof Error ? error.message : 'Unknown' },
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
      documentIds: vectorStore.getDocumentIds(),
    },
  });
}