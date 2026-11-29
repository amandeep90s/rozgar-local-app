import type {
  JobSeekerSkillsResponse,
  PublicJob,
  PublicJobListResponse,
  PublicJobsQuery,
  PublicSkillsQuery,
} from '@repo/contracts';

export abstract class PublicJobsRepository {
  abstract list(query: PublicJobsQuery): Promise<PublicJobListResponse>;
  abstract findById(id: string): Promise<PublicJob>;
  abstract skills(query: PublicSkillsQuery): Promise<JobSeekerSkillsResponse>;
  abstract categories(): Promise<{
    items: Array<{ id: string; name: string; slug: string }>;
  }>;
}
