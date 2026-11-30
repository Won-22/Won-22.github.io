import type {
  Application, Experience, ExperienceInput, Narrative, NarrativeInput, Question, Version,
} from '../../shared/types';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? 'GET',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `요청 실패 (${res.status})`, data.code);
  return data as T;
}

export const api = {
  listExperiences: () => request<Experience[]>('/api/experiences'),
  createExperience: (input: ExperienceInput) => request<Experience>('/api/experiences', { method: 'POST', body: input }),
  updateExperience: (id: string, input: ExperienceInput) => request<Experience>(`/api/experiences/${id}`, { method: 'PUT', body: input }),
  deleteExperience: (id: string) => request<void>(`/api/experiences/${id}`, { method: 'DELETE' }),

  listNarratives: () => request<Narrative[]>('/api/narratives'),
  createNarrative: (input: NarrativeInput) => request<Narrative>('/api/narratives', { method: 'POST', body: input }),
  updateNarrative: (id: string, input: NarrativeInput) => request<Narrative>(`/api/narratives/${id}`, { method: 'PUT', body: input }),
  deleteNarrative: (id: string) => request<void>(`/api/narratives/${id}`, { method: 'DELETE' }),

  listApplications: () => request<Application[]>('/api/applications'),
  createApplication: (input: { company: string; role: string; posting: string }) =>
    request<Application>('/api/applications', { method: 'POST', body: input }),
  getApplication: (id: string) => request<Application>(`/api/applications/${id}`),
  updateApplication: (app: Application) => request<Application>(`/api/applications/${app.id}`, { method: 'PUT', body: app }),
  deleteApplication: (id: string) => request<void>(`/api/applications/${id}`, { method: 'DELETE' }),

  draft: (appId: string, questionId: string, feedback?: string) =>
    request<{ version: Version; question: Question }>(`/api/applications/${appId}/questions/${questionId}/draft`, {
      method: 'POST',
      body: { feedback },
    }),
  health: () => request<{ installed: boolean }>('/api/health/claude'),
};
