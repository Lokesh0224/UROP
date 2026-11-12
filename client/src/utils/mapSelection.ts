export function selectVisibleIssue<T extends { id: string; category: string }>(
  issues: readonly T[], category: string, selectedId: string | null,
) {
  const visible = category === 'all' ? [...issues] : issues.filter((issue) => issue.category === category);
  return { visible, selected: visible.find((issue) => issue.id === selectedId) ?? visible[0] ?? null };
}
