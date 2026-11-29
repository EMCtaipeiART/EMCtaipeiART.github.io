import { describe, expect, it } from 'vitest';
import { codeGithubSource } from '../src/code-github-source';
describe('code repository', () => {
  it('falls back to the data repository for unset CODE settings', () => {
    const env = { GITHUB_OWNER: 'owner', GITHUB_REPO: 'repo', GITHUB_BRANCH: 'branch', GITHUB_TOKEN: 'token' } as unknown as Env;
    expect(codeGithubSource(env)).toEqual({ owner: 'owner', repo: 'repo', branch: 'branch', token: 'token' });
    expect(codeGithubSource({ ...env, CODE_GITHUB_REPO: 'code' })).toMatchObject({ owner: 'owner', repo: 'code', branch: 'branch' });
  });
});
