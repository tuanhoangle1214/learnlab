/**
 * PDF text extraction utilities
 * Uses pdfjs-dist for client-side PDF parsing
 */

import * as pdfjsLib from 'pdfjs-dist';

// Configure pdf.js worker
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
}

export interface PDFPageContent {
  pageNumber: number;
  text: string;
  items: PDFTextItem[];
}

export interface PDFTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
}

export interface ExtractedPDF {
  documentId: string;
  title: string;
  pageCount: number;
  pages: PDFPageContent[];
  fullText: string;
  metadata: {
    author?: string;
    subject?: string;
    keywords?: string;
    creator?: string;
    producer?: string;
    creationDate?: Date;
    modificationDate?: Date;
  };
}

/**
 * Extract text from a PDF file (client-side)
 */
export async function extractPDFText(file: File): Promise<ExtractedPDF> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: PDFPageContent[] = [];
  let fullText = '';

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const items: PDFTextItem[] = textContent.items.map((item: any) => ({
      str: item.str,
      transform: item.transform,
      width: item.width,
      height: item.height,
      fontName: item.fontName,
    }));

    // Sort items by position (top to bottom, left to right)
    items.sort((a, b) => {
      const yDiff = b.transform[5] - a.transform[5];
      if (Math.abs(yDiff) > 5) return yDiff;
      return a.transform[4] - b.transform[4];
    });

    const pageText = items.map(item => item.str).join(' ');
    pages.push({ pageNumber: pageNum, text: pageText, items });
    fullText += pageText + '\n\n';
  }

  const metadata = await pdf.getMetadata();

  const info = metadata.info as Record<string, unknown> | undefined;

  return {
    documentId: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    title: file.name.replace('.pdf', ''),
    pageCount: pdf.numPages,
    pages,
    fullText: fullText.trim(),
    metadata: {
      author: info?.Author as string | undefined,
      subject: info?.Subject as string | undefined,
      keywords: info?.Keywords as string | undefined,
      creator: info?.Creator as string | undefined,
      producer: info?.Producer as string | undefined,
      creationDate: info?.CreationDate ? new Date(info.CreationDate as string) : undefined,
      modificationDate: info?.ModDate ? new Date(info.ModDate as string) : undefined,
    },
  };
}

/**
 * Extract text from PDF on server-side (for API routes)
 * This would use pdf-parse or similar in a real implementation
 */
export async function extractPDFTextServer(buffer: Buffer): Promise<ExtractedPDF> {
  // In a real implementation, use pdf-parse or pdfjs-dist with node canvas
  // For now, return mock structure
  return {
    documentId: `doc_${Date.now()}`,
    title: 'Server-processed PDF',
    pageCount: 0,
    pages: [],
    fullText: '',
    metadata: {},
  };
}

/**
 * Detect mathematical formulas in text (heuristic)
 */
export function detectFormulas(text: string): Array<{ latex: string; context: string; position: number }> {
  const formulas: Array<{ latex: string; context: string; position: number }> = [];

  // Pattern for LaTeX-like formulas
  const patterns = [
    /\\\([^)]+\\\)/g,           // \( ... \)
    /\\\[[^\]]+\\\]/g,         // \[ ... \]
    /\$[^$]+\$/g,              // $ ... $
    /\$\$[^$]+\$\$/g,          // $$ ... $$
    /\\begin\{[^}]+\}.*?\\end\{[^}]+\}/gs, // \begin{...} ... \end{...}
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      formulas.push({
        latex: match[0],
        context: text.slice(Math.max(0, match.index - 100), match.index + match[0].length + 100),
        position: match.index,
      });
    }
  }

  // Also detect common math patterns without LaTeX delimiters
  const mathPatterns = [
    /lim_[^=]+=[^,\n]+/g,
    /∫[^=]+=[^,\n]+/g,
    /∑[^=]+=[^,\n]+/g,
    /∂[^=]+=[^,\n]+/g,
    /∇[^=]+=[^,\n]+/g,
    /[a-zA-Z]_\{[^}]+\}/g,  // subscripts
    /[a-zA-Z]\^\{[^}]+\}/g, // superscripts
  ];

  for (const pattern of mathPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      formulas.push({
        latex: match[0],
        context: text.slice(Math.max(0, match.index - 100), match.index + match[0].length + 100),
        position: match.index,
      });
    }
  }

  return formulas;
}

/**
 * Split text into semantic chunks (by headers, paragraphs, formulas)
 */
export function semanticChunk(text: string, maxChunkSize: number = 1000): string[] {
  const chunks: string[] = [];
  let currentChunk = '';

  // Split by double newlines (paragraphs)
  const paragraphs = text.split(/\n\s*\n/);

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) continue;

    // If adding this paragraph would exceed max size, save current chunk
    if (currentChunk.length + trimmed.length > maxChunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = trimmed;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + trimmed;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Generate a summary of PDF content for quick preview
 */
export function generatePDFSummary(extracted: ExtractedPDF): {
  wordCount: number;
  formulaCount: number;
  keyTerms: string[];
  chapters: string[];
} {
  const words = extracted.fullText.split(/\s+/).filter(w => w.length > 2);
  const formulas = detectFormulas(extracted.fullText);

  // Extract potential chapter/section headers (lines that are short and capitalized)
  const lines = extracted.fullText.split('\n');
  const chapters = lines
    .filter(line => {
      const trimmed = line.trim();
      return trimmed.length > 3 &&
             trimmed.length < 80 &&
             /^[A-ZÀ-Ỹ][a-zà-ỹ\s\d\.:]+$/.test(trimmed) &&
             !trimmed.endsWith('.');
    })
    .slice(0, 10);

  // Simple key term extraction (most frequent meaningful words)
  const stopWords = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'its', 'may', 'new', 'now', 'old', 'see', 'two', 'who', 'boy', 'did', 'man', 'men', 'put', 'say', 'she', 'too', 'use', 'của', 'và', 'cho', 'khi', 'là', 'được', 'có', 'trong', 'với', 'từ', 'để', 'này', 'đó', 'những', 'các', 'một', 'hai', 'ba']);
  const wordFreq = new Map<string, number>();

  for (const word of words) {
    const lower = word.toLowerCase().replace(/[^\w]/g, '');
    if (lower.length > 3 && !stopWords.has(lower)) {
      wordFreq.set(lower, (wordFreq.get(lower) || 0) + 1);
    }
  }

  const keyTerms = Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word]) => word);

  return {
    wordCount: words.length,
    formulaCount: formulas.length,
    keyTerms,
    chapters,
  };
}