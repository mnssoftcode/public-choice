import { apiRequest } from './client';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isFeatured: boolean;
  sortOrder?: number;
  createdAt?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface CategoryResponse {
  data: Category;
}

export interface FeaturedCategoriesResponse {
  data: Category[];
}

export interface CategoryLeaderboardPerson {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  imageUrl: string | null;
  voteCount: number;
  rank: number;
}

export interface CategoryLeaderboardResponse {
  category: Pick<Category, 'id' | 'name' | 'slug'>;
  data: CategoryLeaderboardPerson[];
  pagination: Pagination;
}

function buildQuery(
  params: Record<string, string | number | undefined>,
): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');

  return query ? `?${query}` : '';
}

export const categoriesApi = {
  getAll(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }) {
    return apiRequest<PaginatedResponse<Category>>(
      `/categories${buildQuery(params ?? {})}`,
    );
  },

  getFeatured(limit = 6) {
    return apiRequest<FeaturedCategoriesResponse>(
      `/categories/featured${buildQuery({ limit })}`,
    );
  },

  getBySlug(slug: string) {
    return apiRequest<CategoryResponse>(
      `/categories/${encodeURIComponent(slug)}`,
    );
  },

  getLeaderboard(
    slug: string,
    params?: { page?: number; limit?: number },
  ) {
    return apiRequest<CategoryLeaderboardResponse>(
      `/categories/${encodeURIComponent(slug)}/leaderboard${buildQuery(
        params ?? {},
      )}`,
    );
  },
};
