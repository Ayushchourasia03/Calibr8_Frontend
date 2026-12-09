import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { useMe, useProfile } from '@/api/hooks';
import { PublicProfilePage } from '@/features/social/ProfilePage';

vi.mock('@/api/hooks', () => ({
  qk: { profile: (handle) => ['profile', handle] },
  useMe: vi.fn(),
  useProfile: vi.fn(),
  useGithubProfile: vi.fn(),
  useRefreshGithubProfile: vi.fn(),
  useGithubProjects: vi.fn(),
  useCreateGithubProject: vi.fn(),
  useUpdateGithubProject: vi.fn(),
  useDeleteGithubProject: vi.fn(),
  useUpvoteGithubProject: vi.fn(),
}));

describe('public GitHub profile route', () => {
  beforeEach(() => {
    useMe.mockReturnValue({ data: null });
    useProfile.mockReturnValue({ isPending: true, isError: false });
  });

  it('loads the profile for the route handle instead of a demo profile', () => {
    render(
      <MemoryRouter initialEntries={['/u/ayush2']}>
        <Routes>
          <Route path="/u/:handle" element={<PublicProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(useProfile).toHaveBeenCalledWith('ayush2');
  });
});
