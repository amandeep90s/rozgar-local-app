import {
  LayoutDashboard,
  UserRound,
  Settings,
  BadgeCheck,
  BriefcaseBusiness,
  Bookmark,
  Files,
} from 'lucide-react';

export type PortalRole = 'employer' | 'job-seeker';
export const JOB_SEEKER_SKILLS_PAGE_SIZE = 30;
export const portalNavItems = [
  { id: 'dashboard', label: 'overview', icon: LayoutDashboard },
  { id: 'profile', label: 'profile', icon: UserRound },
  { id: 'jobs', label: 'jobs', icon: BriefcaseBusiness },
  { id: 'applications', label: 'applications', icon: Files },
  { id: 'saved-jobs', label: 'savedJobs', icon: Bookmark },
  { id: 'settings', label: 'settings', icon: Settings },
  { id: 'verification', label: 'verification', icon: BadgeCheck },
] as const;
