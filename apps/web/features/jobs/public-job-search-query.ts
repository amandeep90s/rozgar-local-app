export function publicJobSearchPageHref(currentQuery: string, page: number) {
  const params = new URLSearchParams(currentQuery);
  params.set('page', String(page));
  return `?${params.toString()}`;
}
