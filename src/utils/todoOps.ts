// 메모와 연결할 수 있는 것 (할 일, 반복 시리즈)
type MemoLinked = { memoIds?: string[] };

// 유효한 메모만 연결로 남긴다. 바꿀 게 없으면 받은 객체를 그대로 돌려준다.
export function withValidMemoLinks<T extends MemoLinked>(item: T, valid: Set<string> | null): T {
  if (!valid || !item.memoIds || item.memoIds.length === 0) return item;
  const filtered = item.memoIds.filter(id => valid.has(id));
  if (filtered.length === item.memoIds.length) return item;
  return { ...item, memoIds: filtered.length > 0 ? filtered : undefined };
}

// 목록 전체에서 없어진 메모의 연결을 지운다. 바꿀 게 없으면 받은 배열을 그대로 돌려준다.
export function pruneMemoLinksIn<T extends MemoLinked>(list: T[], valid: Set<string>): T[] {
  const next = list.map(item => withValidMemoLinks(item, valid));
  return next.some((item, i) => item !== list[i]) ? next : list;
}
