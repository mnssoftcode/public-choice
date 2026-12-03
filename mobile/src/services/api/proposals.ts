import { apiRequest } from './client';
import type { Pagination } from './categories';

export type ProposalType = 'PERSON' | 'CATEGORY';

export type ProposalStatus = 'OPEN' | 'PUBLISHED' | 'REJECTED';
export type EnrichmentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'NOT_FOUND'
  | 'FAILED';

export interface ProposalReference {
  id: string;
  name: string;
  slug: string;
}

export interface Proposal {
  id: string;
  type: ProposalType;
  status: ProposalStatus;
  title: string;
  description: string | null;
  threshold: number;
  supportCount: number;

  createdById: string;
  targetCategoryId: string | null;
  publishedPersonId: string | null;
  publishedCategoryId: string | null;

  enrichmentStatus: EnrichmentStatus;
  enrichmentAttempts: number;
  enrichmentError: string | null;
  enrichedAt: string | null;
  enrichmentBio: string | null;
  enrichmentArticleUrl: string | null;
  imageUrl: string | null;
  imageOriginalUrl: string | null;
  imageSource: string | null;
  imageAuthor: string | null;
  imageLicense: string | null;
  imageLicenseUrl: string | null;
  imageSourcePageUrl: string | null;
  imageAttribution: string | null;

  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;

  targetCategory: ProposalReference | null;
  publishedPerson?: ProposalReference | null;
  publishedCategory?: ProposalReference | null;

  supportedByUser: boolean;
}

export interface ProposalsResponse {
  data: Proposal[];
  pagination: Pagination;
}

export interface CreateProposalInput {
  type: ProposalType;
  title: string;
  description?: string;
  targetCategoryId?: string;
}

export interface SupportProposalResponse {
  proposal: Proposal;
  published: boolean;
}

function buildQuery(params: {
  type?: ProposalType;
  page?: number;
  limit?: number;
}): string {
  const query = new URLSearchParams();

  if (params.type) query.set('type', params.type);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));

  const suffix = query.toString();

  return suffix ? `?${suffix}` : '';
}

export const proposalsApi = {
  getAll(
    token: string,
    params?: {
      type?: ProposalType;
      page?: number;
      limit?: number;
    },
  ) {
    return apiRequest<ProposalsResponse>(
      `/proposals${buildQuery(params ?? {})}`,
      { token },
    );
  },

  create(token: string, input: CreateProposalInput) {
    return apiRequest<Proposal>('/proposals', {
      method: 'POST',
      token,
      body: input,
    });
  },

  support(token: string, proposalId: string) {
    return apiRequest<SupportProposalResponse>(
      `/proposals/${encodeURIComponent(proposalId)}/support`,
      {
        method: 'POST',
        token,
      },
    );
  },
};
