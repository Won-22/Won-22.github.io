import type { DraftResult } from '../shared/types';

// JSON에서 text 필드를 읽는 데 성공했을 때만 결과를 돌려주고, 아니면 null.
export function tryParseDraftResponse(raw: string, validIds: string[]): DraftResult | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const obj = JSON.parse(raw.slice(start, end + 1)) as { text?: unknown; usedExperienceIds?: unknown };
      if (typeof obj.text === 'string') {
        const ids = Array.isArray(obj.usedExperienceIds)
          ? obj.usedExperienceIds.filter((id): id is string => typeof id === 'string' && validIds.includes(id))
          : [];
        return { text: obj.text.trim(), usedExperienceIds: ids };
      }
    } catch {
      // JSON이 아님: 아래에서 원문 전체를 본문으로 사용
    }
  }
  return null;
}

export function parseDraftResponse(raw: string, validIds: string[]): DraftResult {
  return tryParseDraftResponse(raw, validIds) ?? { text: raw.trim(), usedExperienceIds: [] };
}
