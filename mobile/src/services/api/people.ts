import { apiRequest } from './client';
import type { PaginatedResponse } from './categories';

export interface Person {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  imageUrl: string | null;
  createdAt?: string;
}

export interface PersonCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PersonProfile extends Person {
  categories: PersonCategory[];
}

export interface PersonCategoryStatistic extends PersonCategory {
  voteCount: number;
  rank: number;
}

export interface PersonGlobalStatistics {
  voteCount: number;
  rank: number | null;
}

export interface PersonStatisticsResponse {
  data: {
    person: Person;
    global: PersonGlobalStatistics;
    categories: PersonCategoryStatistic[];
  };
}

export interface PersonProfileResponse {
  data: PersonProfile;
}

export interface PersonWithCategories extends Person {
  categories: PersonCategory[];
  voteCount?: number;
  rank?: number;
}

export const peopleApi = {
  getAll(params?: { search?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams();

    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const suffix = query.toString();

    return apiRequest<PaginatedResponse<PersonWithCategories>>(
      `/people${suffix ? `?${suffix}` : ''}`,
    );
  },

  getBySlug(slug: string) {
    return apiRequest<PersonProfileResponse>(
      `/people/${encodeURIComponent(slug)}`,
    );
  },

  getStatistics(slug: string) {
    return apiRequest<PersonStatisticsResponse>(
      `/people/${encodeURIComponent(slug)}/statistics`,
    );
  },

  getGlobalLeaderboard(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const query = new URLSearchParams();

    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const suffix = query.toString();

    return apiRequest<PaginatedResponse<PersonWithCategories>>(
      `/people/leaderboard${suffix ? `?${suffix}` : ''}`,
    );
  },
};
