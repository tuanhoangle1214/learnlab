/**
 * In-memory vector store for RAG (development only)
 * Stores document chunks with embeddings for semantic search
 */

export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  embedding: number[];
  metadata: {
    page?: number;
    section?: string;
    chapter?: string;
    type?: 'text' | 'formula' | 'definition' | 'theorem' | 'example';
    title?: string;
    subject?: string;
    filename?: string;
    [key: string]: any;
  };
}

export interface SearchResult {
  chunk: DocumentChunk;
  score: number;
}

class InMemoryVectorStore {
  private chunks: Map<string, DocumentChunk> = new Map();
  private documentChunks: Map<string, string[]> = new Map(); // documentId -> chunkIds

  /**
   * Add chunks to the store
   */
  addChunks(chunks: DocumentChunk[]): void {
    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk);
      const docChunks = this.documentChunks.get(chunk.documentId) || [];
      docChunks.push(chunk.id);
      this.documentChunks.set(chunk.documentId, docChunks);
    }
  }

  /**
   * Remove all chunks for a document
   */
  removeDocument(documentId: string): void {
    const chunkIds = this.documentChunks.get(documentId) || [];
    for (const chunkId of chunkIds) {
      this.chunks.delete(chunkId);
    }
    this.documentChunks.delete(documentId);
  }

  /**
   * Get all chunks for a document
   */
  getDocumentChunks(documentId: string): DocumentChunk[] {
    const chunkIds = this.documentChunks.get(documentId) || [];
    return chunkIds.map(id => this.chunks.get(id)!).filter(Boolean);
  }

  /**
   * Cosine similarity between two vectors
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Search for similar chunks
   */
  search(queryEmbedding: number[], options: {
    topK?: number;
    documentIds?: string[];
    threshold?: number;
  } = {}): SearchResult[] {
    const { topK = 5, documentIds, threshold = 0.3 } = options;

    let candidateChunks: DocumentChunk[] = [];

    if (documentIds && documentIds.length > 0) {
      for (const docId of documentIds) {
        candidateChunks.push(...this.getDocumentChunks(docId));
      }
    } else {
      candidateChunks = Array.from(this.chunks.values());
    }

    const results: SearchResult[] = candidateChunks
      .map(chunk => ({
        chunk,
        score: this.cosineSimilarity(queryEmbedding, chunk.embedding)
      }))
      .filter(r => r.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return results;
  }

  /**
   * Get all document IDs in store
   */
  getDocumentIds(): string[] {
    return Array.from(this.documentChunks.keys());
  }

  /**
   * Get total chunk count
   */
  getChunkCount(): number {
    return this.chunks.size;
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.chunks.clear();
    this.documentChunks.clear();
  }
}

// Singleton instance
export const vectorStore = new InMemoryVectorStore();

/**
 * Generate a simple hash-based embedding for development
 * In production, use a real embedding model (OpenAI text-embedding-3-small, etc.)
 */
export function generateMockEmbedding(text: string, dimensions: number = 384): number[] {
  // Simple deterministic "embedding" based on text content
  // This is NOT a real embedding - just for development demonstration
  const hash = simpleHash(text);
  const embedding = new Array(dimensions).fill(0);

  // Use text characteristics to create a pseudo-embedding
  const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const charCodes = text.split('').map(c => c.charCodeAt(0));

  for (let i = 0; i < dimensions; i++) {
    let val = 0;
    // Mix in word-based features
    for (const word of words.slice(0, 10)) {
      val += simpleHash(word + i) / 1e9;
    }
    // Mix in character-based features
    for (const code of charCodes.slice(0, 20)) {
      val += Math.sin(code * (i + 1)) * 0.1;
    }
    // Add hash-based noise
    val += (simpleHash(text + i) % 1000) / 10000;
    embedding[i] = val;
  }

  // Normalize
  const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
  return norm > 0 ? embedding.map(v => v / norm) : embedding;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

/**
 * Chunk text into overlapping segments for better retrieval
 */
export function chunkText(text: string, options: {
  chunkSize?: number;
  overlap?: number;
  documentId: string;
  metadata?: DocumentChunk['metadata'];
} = { chunkSize: 500, overlap: 100, documentId: '' }): DocumentChunk[] {
  const { chunkSize = 500, overlap = 100, documentId, metadata = {} } = options;

  if (!documentId) {
    throw new Error('documentId is required');
  }

  // Split by paragraphs first
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const chunks: DocumentChunk[] = [];
  let currentChunk = '';
  let chunkIndex = 0;

  for (const paragraph of paragraphs) {
    // If adding this paragraph exceeds chunk size, save current chunk
    if (currentChunk.length + paragraph.length > chunkSize && currentChunk.length > 0) {
      const chunk: DocumentChunk = {
        id: `${documentId}_chunk_${chunkIndex++}`,
        documentId,
        content: currentChunk.trim(),
        embedding: generateMockEmbedding(currentChunk),
        metadata
      };
      chunks.push(chunk);

      // Start new chunk with overlap
      const words = currentChunk.split(/\s+/);
      const overlapWords = words.slice(-Math.floor(overlap / 5)); // approximate
      currentChunk = overlapWords.join(' ') + ' ' + paragraph;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
    }
  }

  // Don't forget the last chunk
  if (currentChunk.trim().length > 0) {
    const chunk: DocumentChunk = {
      id: `${documentId}_chunk_${chunkIndex}`,
      documentId,
      content: currentChunk.trim(),
      embedding: generateMockEmbedding(currentChunk),
      metadata
    };
    chunks.push(chunk);
  }

  return chunks;
}

/**
 * Process a document: extract text, chunk, generate embeddings, store
 */
export async function processDocument(
  documentId: string,
  text: string,
  metadata: DocumentChunk['metadata'] = {}
): Promise<number> {
  const chunks = chunkText(text, { documentId, metadata });
  vectorStore.addChunks(chunks);
  return chunks.length;
}