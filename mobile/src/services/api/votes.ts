import { apiRequest } from './client';
import type { Pagination } from './categories';

export interface MyVote {
  id: string;
  createdAt: string;
  lastChangedAt: string;
  nextChangeAllowedAt: string;
  canChange: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
    status: string;
  };
  person: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
    status: string;
  };
}

export interface MyVotesResponse {
  data: MyVote[];
  total: number;
}

export interface VoteHistoryItem {
  id: string;
  voteId: string;
  action: 'CAST' | 'CHANGE';
  previousPersonId: string | null;
  previousPersonName: string | null;
  newPersonId: string;
  newPersonName: string;
  changedAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface VoteHistoryResponse {
  data: VoteHistoryItem[];
  pagination: Pagination;
}

export const votesApi = {
  getMyVotes(token: string) {
    return apiRequest<MyVotesResponse>('/votes/me', { token });
  },

  createVote(token: string, categoryId: string, personId: string) {
    return apiRequest<{ message?: string }>('/votes', {
      method: 'POST',
      token,
      body: { categoryId, personId },
    });
  },

  changeVote(token: string, categoryId: string, personId: string) {
    return apiRequest<{ message?: string }>(
      `/votes/${encodeURIComponent(categoryId)}`,
      {
        method: 'PATCH',
        token,
        body: { personId },
      },
    );
  },

  getHistory(token: string, page = 1, limit = 20) {
    return apiRequest<VoteHistoryResponse>(
      `/votes/me/history?page=${page}&limit=${limit}`,
      { token },
    );
  },
};
