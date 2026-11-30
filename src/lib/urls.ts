export function normalizeBase(base: string | undefined): string {
  const value = base?.trim() || '/';
  if (value === '/') return value;

  if (!/^\/(?:[A-Za-z0-9][A-Za-z0-9._~-]*\/)*[A-Za-z0-9][A-Za-z0-9._~-]*\/?$/.test(value)) {
    throw new Error(`Invalid site base: ${value}`);
  }
  return `${value.replace(/\/$/, '')}/`;
}

export function withBase(path: string, base: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || base === '/') return path;

  const prefix = base.replace(/\/$/, '');
  const pathname = path.split(/[?#]/, 1)[0];
  if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return path;
  return prefix + path;
}
