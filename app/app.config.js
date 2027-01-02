const { execFileSync } = require('child_process');

function readGit(args) {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

module.exports = ({ config }) => {
  const gitSha = process.env.EAS_BUILD_GIT_COMMIT_HASH
    ? process.env.EAS_BUILD_GIT_COMMIT_HASH.slice(0, 7)
    : readGit(['rev-parse', '--short=7', 'HEAD']);
  const gitBranch =
    process.env.EAS_BUILD_GIT_BRANCH || readGit(['rev-parse', '--abbrev-ref', 'HEAD']);
  const buildDate = new Date().toISOString().slice(0, 10);

  return {
    ...config,
    extra: {
      ...config.extra,
      gitSha,
      gitBranch,
      buildDate,
    },
  };
};
