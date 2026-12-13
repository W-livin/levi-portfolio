export const interlockDemoPath = '/demos/interlock/';

export const tidalVideo = {
  project: '/projects/tidal-archive/',
  path: '/videos/tidal-archive-fd44adf6.mp4',
  sha256: 'fd44adf61ed1d4cce4eb28b1fc0be7d99786bea130669593151d3ef70dbe3d4d',
  duration: 162,
  chapters: [
    { seconds: 6, title: '小关' },
    { seconds: 39.05, title: 'Boss 战' },
    { seconds: 142.217, title: '资产工作台' },
  ],
} as const;

export const tidalDemo = {
  project: tidalVideo.project,
  path: '/downloads/TidalArchive-20261213-windows-x64.zip',
  label: '下载 Windows Demo · 163 MiB',
  sha256: '8b8a3ead09846418c2d348ed1b994ca31fbb74a70586ae4373b99635608e0da9',
} as const;

export function standalonePaths(demoDirectory: string | undefined): string[] {
  return demoDirectory ? [interlockDemoPath] : [];
}
