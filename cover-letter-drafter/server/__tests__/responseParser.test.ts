import { describe, it, expect } from 'vitest';
import { parseDraftResponse } from '../responseParser';

describe('parseDraftResponse', () => {
  it('정상 JSON을 읽는다', () => {
    expect(parseDraftResponse('{"text":"본문","usedExperienceIds":["e1"]}', ['e1'])).toEqual({
      text: '본문', usedExperienceIds: ['e1'],
    });
  });

  it('코드 블록으로 감싼 JSON을 읽는다', () => {
    const raw = '```json\n{"text":"본문 {괄호}","usedExperienceIds":[]}\n```';
    expect(parseDraftResponse(raw, []).text).toBe('본문 {괄호}');
  });

  it('없는 id는 버린다', () => {
    const raw = '{"text":"본문","usedExperienceIds":["e1","ghost",3]}';
    expect(parseDraftResponse(raw, ['e1']).usedExperienceIds).toEqual(['e1']);
  });

  it('usedExperienceIds가 없으면 빈 배열', () => {
    expect(parseDraftResponse('{"text":"본문"}', []).usedExperienceIds).toEqual([]);
  });

  it('JSON이 아니면 전체를 본문으로 쓴다', () => {
    expect(parseDraftResponse('  그냥 글입니다  ', ['e1'])).toEqual({ text: '그냥 글입니다', usedExperienceIds: [] });
  });

  it('text가 문자열이 아니면 전체를 본문으로 쓴다', () => {
    const raw = '{"foo":1}';
    expect(parseDraftResponse(raw, [])).toEqual({ text: raw, usedExperienceIds: [] });
  });
});
