import {
  Article,
  Author,
  Book,
  Issue,
  Journal,
  NewsPost,
  TeamMember,
  TrainingEvent,
  TrainingResource,
  User,
  UserRole,
} from '../types';

export function mapProfile(row: {
  id: string;
  name: string;
  email: string;
  institution: string;
  role: string;
  created_at: string;
}): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    institution: row.institution,
    role: row.role as UserRole,
    createdAt: row.created_at,
  };
}

export function mapJournal(row: Record<string, unknown>): Journal {
  return {
    id: row.id as string,
    title: row.title as string,
    issn: row.issn as string,
    description: row.description as string,
    discipline: row.discipline as Journal['discipline'],
    publicationType: row.publication_type as Journal['publicationType'],
    accessType: row.access_type as Journal['accessType'],
    coverImage: row.cover_image as string,
    keywords: row.keywords as string[],
    editorName: row.editor_name as string,
    establishedYear: row.established_year as number,
  };
}

export function mapIssue(row: Record<string, unknown>): Issue {
  return {
    id: row.id as string,
    journalId: row.journal_id as string,
    volume: row.volume as number,
    issueNumber: row.issue_number as number,
    year: row.year as number,
    coverImage: row.cover_image as string,
    season: row.season as string | undefined,
  };
}

export function mapArticle(row: Record<string, unknown>): Article {
  return {
    id: row.id as string,
    issueId: row.issue_id as string,
    journalId: row.journal_id as string,
    title: row.title as string,
    authors: row.authors as Author[],
    abstract: row.abstract as string,
    keywords: row.keywords as string[],
    pageRange: row.page_range as string,
    doi: row.doi as string | undefined,
    pdfUrl: row.pdf_url as string,
    publishedDate: row.published_date as string,
    accessType: (row.access_type as Article['accessType']) ?? 'open',
    price: Number(row.price ?? 0),
    allowDownload: row.allow_download !== false,
  };
}

export function mapBook(row: Record<string, unknown>): Book {
  return {
    id: row.id as string,
    title: row.title as string,
    author: row.author as string,
    authorBio: row.author_bio as string,
    description: row.description as string,
    price: Number(row.price),
    coverImage: row.cover_image as string,
    isbn: row.isbn as string,
    pages: row.pages as number,
    publishedYear: row.published_year as number,
    categories: row.categories as string[],
    tableOfContents: row.table_of_contents as string[],
    sampleChapterUrl: row.sample_chapter_url as string | undefined,
    downloadUrl: row.download_url as string,
    authorId: row.author_id as string | undefined,
  };
}

export function mapTrainingEvent(row: Record<string, unknown>): TrainingEvent {
  return {
    id: row.id as string,
    title: row.title as string,
    type: row.type as TrainingEvent['type'],
    date: row.event_date as string,
    time: row.event_time as string,
    location: row.location as string,
    description: row.description as string,
    registrationUrl: row.registration_url as string | undefined,
    isRegistered: false,
  };
}

export function mapTrainingResource(row: Record<string, unknown>): TrainingResource {
  return {
    id: row.id as string,
    title: row.title as string,
    type: row.type as TrainingResource['type'],
    description: row.description as string,
    downloadUrl: row.download_url as string | undefined,
    videoUrl: row.video_url as string | undefined,
  };
}

export function mapNewsPost(row: Record<string, unknown>): NewsPost {
  return {
    id: row.id as string,
    title: row.title as string,
    excerpt: row.excerpt as string,
    content: row.content as string,
    category: row.category as NewsPost['category'],
    featuredImage: row.featured_image as string,
    publishedDate: row.published_date as string,
    author: row.author as string,
  };
}

export function mapTeamMember(row: Record<string, unknown>): TeamMember {
  return {
    id: row.id as string,
    name: row.name as string,
    title: row.title as string,
    bio: row.bio as string,
    image: row.image as string,
  };
}
