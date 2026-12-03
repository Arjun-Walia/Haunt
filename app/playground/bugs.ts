/** `?fixed=1` turns the planted bugs off so the demo can show a before/after rerun. */
export function isFixed(searchParams: Record<string, string | string[] | undefined>): boolean {
  return searchParams.fixed === "1";
}

export function keepFixed(path: string, fixed: boolean): string {
  return fixed ? `${path}?fixed=1` : path;
}
