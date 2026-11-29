export function codeGithubSource(env: Env): { owner: string; repo: string; branch: string; token?: string } {
  const text = (value: unknown) => String(value ?? '').trim();
  return {
    owner: text(env.CODE_GITHUB_OWNER) || text(env.GITHUB_OWNER) || 'EMCtaipeiART',
    repo: text(env.CODE_GITHUB_REPO) || text(env.GITHUB_REPO) || 'EMCtaipeiART.github.io',
    branch: text(env.CODE_GITHUB_BRANCH) || text(env.GITHUB_BRANCH) || 'main',
    token: text(env.GITHUB_TOKEN) || undefined
  };
}
