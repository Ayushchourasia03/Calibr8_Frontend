import { describe, expect, it } from 'vitest';
import { qk } from '@/api/hooks';

describe('GitHub project query keys', () => {
  it('separates viewer-specific upvote state', () => {
    expect(qk.githubProjects('owner-id', 'viewer-a')).not.toEqual(qk.githubProjects('owner-id', 'viewer-b'));
  });
});
