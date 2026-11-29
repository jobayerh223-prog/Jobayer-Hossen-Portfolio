export type CmsSection =
  | 'projects'
  | 'services'
  | 'testimonials'
  | 'experiences';

export interface ProjectRecord {
  id: string;
  title: string;
  category: string;
  tags: string[];
  metrics: string;
  client: string;
  description: string;
  image: string;
  challenge: string;
  solution: string;
  results: string[];
  sortOrder: number;
}

export interface ServiceRecord {
  id: string;
  title: string;
  caption: string;
  highlighted: boolean;
  shortDesc: string;
  fullDesc: string;
  deliverables: string[];
  tools: string[];
  timeline: string;
  idealFor: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  sortOrder: number;
}

export interface TestimonialRecord {
  id: string;
  author: string;
  role: string;
  company: string;
  avatar: string;
  rating: number;
  quote: string;
  metrics: string;
  sortOrder: number;
}

export interface ExperienceRecord {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  description: string;
  metrics: string;
  achievements: string[];
  image: string;
  sortOrder: number;
}

export interface SiteContentData {
  projects: ProjectRecord[];
  services: ServiceRecord[];
  testimonials: TestimonialRecord[];
  experiences: ExperienceRecord[];
}

export interface SiteContentResponse {
  data: SiteContentData;
  storage: 'postgres' | 'local';
  authRequired: boolean;
}

export type CmsRecordMap = {
  projects: ProjectRecord;
  services: ServiceRecord;
  testimonials: TestimonialRecord;
  experiences: ExperienceRecord;
};
