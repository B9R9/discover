import Constants from 'expo-constants';

export interface VersionInfo {
  version?: string | null;
  buildNumber?: string | null;
  gitSha?: string | null;
  gitBranch?: string | null;
  buildDate?: string | null;
}

const DEFAULT_BRANCHES = new Set(['', 'main', 'HEAD']);

export function formatAppVersion(info: VersionInfo): string {
  const base = info.version?.trim() || '1.0.0';
  const build = info.buildNumber?.trim();
  const versionPart = build && build !== base ? `${base} (${build})` : base;

  const sha = info.gitSha?.trim() || '';
  const branch = info.gitBranch?.trim() || '';
  const ref = branch && !DEFAULT_BRANCHES.has(branch) ? (sha ? `${branch}@${sha}` : branch) : sha;

  const date = info.buildDate?.trim() || '';
  return [versionPart, ref, date].filter(Boolean).join(' · ');
}

function readExtraString(extra: unknown, key: string): string | null {
  if (typeof extra !== 'object' || extra === null) return null;
  const value = (extra as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
}

export function appVersionLabel(): string {
  const expoConfig = Constants.expoConfig;
  const extra = expoConfig?.extra;
  return formatAppVersion({
    version: expoConfig?.version ?? Constants.nativeAppVersion,
    buildNumber: Constants.nativeBuildVersion,
    gitSha: readExtraString(extra, 'gitSha'),
    gitBranch: readExtraString(extra, 'gitBranch'),
    buildDate: readExtraString(extra, 'buildDate'),
  });
}
