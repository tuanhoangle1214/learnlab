type Document = {
  structure: { chapters: string[] };
};

export const documentsApi = {
  getStructure: (id: string) => fetchApi<ApiResponse<Document['structure']>>(`/documents/${id}/structure`)
};

function fetchApi<T>(url: string): Promise<T> {
  return Promise.resolve({} as T);
}

type ApiResponse<T> = { data: T };