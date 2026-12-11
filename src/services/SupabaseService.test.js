import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { from, rpc } = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from, rpc }),
}));

import {
  getEducationData,
  getProfile,
  getProjects,
  recordButtonClick,
} from './SupabaseService.jsx';

describe('SupabaseService', () => {
  let query;

  beforeEach(() => {
    vi.clearAllMocks();
    query = {
      select: vi.fn(),
      eq: vi.fn(),
      single: vi.fn(),
      order: vi.fn(),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    from.mockReturnValue(query);
    rpc.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches a profile by user ID and returns its data', async () => {
    const profile = { Name: 'Ada', about: 'Engineer' };
    query.single.mockResolvedValue({ data: profile, error: null });

    await expect(getProfile('user-1')).resolves.toBe(profile);
    expect(from).toHaveBeenCalledWith('profileDB');
    expect(query.select).toHaveBeenCalledWith('Name,about');
    expect(query.eq).toHaveBeenCalledWith('id', 'user-1');
  });

  it('fetches projects in descending creation order', async () => {
    const projects = [{ id: 'project-1' }];
    query.order.mockResolvedValue({ data: projects, error: null });

    await expect(getProjects()).resolves.toBe(projects);
    expect(from).toHaveBeenCalledWith('projectData');
    expect(query.select).toHaveBeenCalledWith('*');
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('fetches education in descending education ID order', async () => {
    const education = [{ education_id: 1 }];
    query.order.mockResolvedValue({ data: education, error: null });

    await expect(getEducationData()).resolves.toBe(education);
    expect(from).toHaveBeenCalledWith('EducationData');
    expect(query.select).toHaveBeenCalledWith('*');
    expect(query.order).toHaveBeenCalledWith('education_id', { ascending: false });
  });

  it.each([
    ['profile', () => getProfile('user-1'), 'single'],
    ['projects', () => getProjects(), 'order'],
    ['education', () => getEducationData(), 'order'],
  ])('propagates errors when fetching %s', async (_name, fetchData, terminalMethod) => {
    const error = new Error('Supabase request failed');
    query[terminalMethod].mockResolvedValue({ data: null, error });

    await expect(fetchData()).rejects.toBe(error);
  });

  it('records a button click using the increment RPC', async () => {
    await recordButtonClick('hero-cta');

    expect(rpc).toHaveBeenCalledWith('increment_button_click', {
      p_button_id: 'hero-cta',
    });
  });

  it('logs RPC errors without rejecting the caller', async () => {
    const error = new Error('RPC failed');
    rpc.mockResolvedValue({ error });
    const errorLogger = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(recordButtonClick('hero-cta')).resolves.toBeUndefined();
    expect(errorLogger).toHaveBeenCalledWith(
      'Failed to record hero-cta click:',
      error,
    );
  });
});
