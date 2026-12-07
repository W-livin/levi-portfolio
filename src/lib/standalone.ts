export const interlockDemoPath = '/demos/interlock/';

export function standalonePaths(demoDirectory: string | undefined): string[] {
  return demoDirectory ? [interlockDemoPath] : [];
}
