import { supabase } from '../lib/supabase';
import {
  mapArticle,
  mapBook,
  mapJournal,
  mapNewsPost,
  mapTeamMember,
  mapTrainingEvent,
  mapTrainingResource,
} from '../lib/mappers';
import {
  AccessType,
  Article,
  ArticleAccessType,
  Author,
  Book,
  Discipline,
  Journal,
  NewsPost,
  PublicationType,
  TeamMember,
  TrainingEvent,
  TrainingResource,
} from '../types';

export interface AdminSubmission {
  id: string;
  userId?: string;
  title: string;
  authors: string;
  institution: string;
  email: string;
  abstract: string;
  keywords: string[];
  fileUrl?: string;
  status: 'pending' | 'reviewing' | 'accepted' | 'rejected';
  submittedDate: string;
}

export interface ContentStats {
  journals: number;
  books: number;
  news: number;
  submissions: number;
  pendingSubmissions: number;
}

function mapSubmission(row: Record<string, unknown>): AdminSubmission {
  return {
    id: row.id as string,
    userId: row.user_id as string | undefined,
    title: row.title as string,
    authors: row.authors as string,
    institution: row.institution as string,
    email: row.email as string,
    abstract: row.abstract as string,
    keywords: row.keywords as string[],
    fileUrl: row.file_url as string | undefined,
    status: row.status as AdminSubmission['status'],
    submittedDate: row.submitted_date as string,
  };
}

export async function fetchContentStats(): Promise<ContentStats> {
  const [journals, books, news, submissions] = await Promise.all([
    supabase.from('journals').select('id', { count: 'exact', head: true }),
    supabase.from('books').select('id', { count: 'exact', head: true }),
    supabase.from('news_posts').select('id', { count: 'exact', head: true }),
    supabase.from('manuscript_submissions').select('id, status'),
  ]);

  if (journals.error) throw journals.error;
  if (books.error) throw books.error;
  if (news.error) throw news.error;
  if (submissions.error) throw submissions.error;

  const submissionRows = submissions.data ?? [];
  return {
    journals: journals.count ?? 0,
    books: books.count ?? 0,
    news: news.count ?? 0,
    submissions: submissionRows.length,
    pendingSubmissions: submissionRows.filter((s) => s.status === 'pending').length,
  };
}

// Journals
export async function adminFetchJournals(): Promise<Journal[]> {
  const { data, error } = await supabase.from('journals').select('*').order('title');
  if (error) throw error;
  return (data ?? []).map(mapJournal);
}

export async function adminCreateJournal(journal: Omit<Journal, 'id'> & { id: string }): Promise<Journal> {
  const { data, error } = await supabase
    .from('journals')
    .insert({
      id: journal.id,
      title: journal.title,
      issn: journal.issn,
      description: journal.description,
      discipline: journal.discipline,
      publication_type: journal.publicationType,
      access_type: journal.accessType,
      cover_image: journal.coverImage,
      keywords: journal.keywords,
      editor_name: journal.editorName,
      established_year: journal.establishedYear,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapJournal(data);
}

export async function adminUpdateJournal(id: string, journal: Partial<Journal>): Promise<Journal> {
  const { data, error } = await supabase
    .from('journals')
    .update({
      ...(journal.title !== undefined && { title: journal.title }),
      ...(journal.issn !== undefined && { issn: journal.issn }),
      ...(journal.description !== undefined && { description: journal.description }),
      ...(journal.discipline !== undefined && { discipline: journal.discipline }),
      ...(journal.publicationType !== undefined && { publication_type: journal.publicationType }),
      ...(journal.accessType !== undefined && { access_type: journal.accessType }),
      ...(journal.coverImage !== undefined && { cover_image: journal.coverImage }),
      ...(journal.keywords !== undefined && { keywords: journal.keywords }),
      ...(journal.editorName !== undefined && { editor_name: journal.editorName }),
      ...(journal.establishedYear !== undefined && { established_year: journal.establishedYear }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapJournal(data);
}

export async function adminDeleteJournal(id: string): Promise<void> {
  const { error } = await supabase.from('journals').delete().eq('id', id);
  if (error) throw error;
}

// Books
export async function adminFetchBooks(): Promise<Book[]> {
  const { data, error } = await supabase.from('books').select('*').order('title');
  if (error) throw error;
  return (data ?? []).map(mapBook);
}

export async function adminCreateBook(book: Omit<Book, 'id'> & { id: string }): Promise<Book> {
  const { data, error } = await supabase
    .from('books')
    .insert({
      id: book.id,
      title: book.title,
      author: book.author,
      author_bio: book.authorBio,
      description: book.description,
      price: book.price,
      cover_image: book.coverImage,
      isbn: book.isbn,
      pages: book.pages,
      published_year: book.publishedYear,
      categories: book.categories,
      table_of_contents: book.tableOfContents,
      sample_chapter_url: book.sampleChapterUrl ?? null,
      download_url: book.downloadUrl,
      author_id: book.authorId ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapBook(data);
}

export async function adminUpdateBook(id: string, book: Partial<Book>): Promise<Book> {
  const { data, error } = await supabase
    .from('books')
    .update({
      ...(book.title !== undefined && { title: book.title }),
      ...(book.author !== undefined && { author: book.author }),
      ...(book.authorBio !== undefined && { author_bio: book.authorBio }),
      ...(book.description !== undefined && { description: book.description }),
      ...(book.price !== undefined && { price: book.price }),
      ...(book.coverImage !== undefined && { cover_image: book.coverImage }),
      ...(book.isbn !== undefined && { isbn: book.isbn }),
      ...(book.pages !== undefined && { pages: book.pages }),
      ...(book.publishedYear !== undefined && { published_year: book.publishedYear }),
      ...(book.categories !== undefined && { categories: book.categories }),
      ...(book.tableOfContents !== undefined && { table_of_contents: book.tableOfContents }),
      ...(book.sampleChapterUrl !== undefined && { sample_chapter_url: book.sampleChapterUrl }),
      ...(book.downloadUrl !== undefined && { download_url: book.downloadUrl }),
      ...(book.authorId !== undefined && { author_id: book.authorId }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapBook(data);
}

export async function adminDeleteBook(id: string): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', id);
  if (error) throw error;
}

// News
export async function adminFetchNews(): Promise<NewsPost[]> {
  const { data, error } = await supabase
    .from('news_posts')
    .select('*')
    .order('published_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapNewsPost);
}

export async function adminCreateNews(post: Omit<NewsPost, 'id'> & { id: string }): Promise<NewsPost> {
  const { data, error } = await supabase
    .from('news_posts')
    .insert({
      id: post.id,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      category: post.category,
      featured_image: post.featuredImage,
      published_date: post.publishedDate,
      author: post.author,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapNewsPost(data);
}

export async function adminUpdateNews(id: string, post: Partial<NewsPost>): Promise<NewsPost> {
  const { data, error } = await supabase
    .from('news_posts')
    .update({
      ...(post.title !== undefined && { title: post.title }),
      ...(post.excerpt !== undefined && { excerpt: post.excerpt }),
      ...(post.content !== undefined && { content: post.content }),
      ...(post.category !== undefined && { category: post.category }),
      ...(post.featuredImage !== undefined && { featured_image: post.featuredImage }),
      ...(post.publishedDate !== undefined && { published_date: post.publishedDate }),
      ...(post.author !== undefined && { author: post.author }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapNewsPost(data);
}

export async function adminDeleteNews(id: string): Promise<void> {
  const { error } = await supabase.from('news_posts').delete().eq('id', id);
  if (error) throw error;
}

// Submissions
export async function adminFetchSubmissions(): Promise<AdminSubmission[]> {
  const { data, error } = await supabase
    .from('manuscript_submissions')
    .select('*')
    .order('submitted_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapSubmission);
}

export async function adminUpdateSubmissionStatus(
  id: string,
  status: AdminSubmission['status']
): Promise<AdminSubmission> {
  const { data, error } = await supabase
    .from('manuscript_submissions')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapSubmission(data);
}

export const emptyJournalForm = (): Omit<Journal, 'id'> & { id: string } => ({
  id: '',
  title: '',
  issn: '',
  description: '',
  discipline: 'theology-religious-studies' as Discipline,
  publicationType: 'peer-reviewed' as PublicationType,
  accessType: 'open-access' as AccessType,
  coverImage: 'https://picsum.photos/seed/journal/400/560',
  keywords: [],
  editorName: '',
  establishedYear: new Date().getFullYear(),
});

export const emptyBookForm = (): Omit<Book, 'id'> & { id: string } => ({
  id: '',
  title: '',
  author: '',
  authorBio: '',
  description: '',
  price: 0,
  coverImage: 'https://picsum.photos/seed/book/400/560',
  isbn: '',
  pages: 0,
  publishedYear: new Date().getFullYear(),
  categories: [],
  tableOfContents: [],
  sampleChapterUrl: '',
  downloadUrl: '#',
});

export const emptyNewsForm = (): Omit<NewsPost, 'id'> & { id: string } => ({
  id: '',
  title: '',
  excerpt: '',
  content: '',
  category: 'news',
  featuredImage: 'https://picsum.photos/seed/news/800/400',
  publishedDate: new Date().toISOString().split('T')[0],
  author: 'Editorial Team',
});

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  userId: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  items: { bookTitle: string; quantity: number; unitPrice: number }[];
}

// Training events
export async function adminFetchTrainingEvents(): Promise<TrainingEvent[]> {
  const { data, error } = await supabase.from('training_events').select('*').order('event_date');
  if (error) throw error;
  return (data ?? []).map(mapTrainingEvent);
}

export async function adminCreateTrainingEvent(
  event: Omit<TrainingEvent, 'isRegistered'> & { id: string }
): Promise<TrainingEvent> {
  const { data, error } = await supabase
    .from('training_events')
    .insert({
      id: event.id,
      title: event.title,
      type: event.type,
      event_date: event.date,
      event_time: event.time,
      location: event.location,
      description: event.description,
      registration_url: event.registrationUrl ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapTrainingEvent(data);
}

export async function adminUpdateTrainingEvent(
  id: string,
  event: Partial<TrainingEvent>
): Promise<TrainingEvent> {
  const { data, error } = await supabase
    .from('training_events')
    .update({
      ...(event.title !== undefined && { title: event.title }),
      ...(event.type !== undefined && { type: event.type }),
      ...(event.date !== undefined && { event_date: event.date }),
      ...(event.time !== undefined && { event_time: event.time }),
      ...(event.location !== undefined && { location: event.location }),
      ...(event.description !== undefined && { description: event.description }),
      ...(event.registrationUrl !== undefined && { registration_url: event.registrationUrl }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapTrainingEvent(data);
}

export async function adminDeleteTrainingEvent(id: string): Promise<void> {
  const { error } = await supabase.from('training_events').delete().eq('id', id);
  if (error) throw error;
}

// Training resources
export async function adminFetchTrainingResources(): Promise<TrainingResource[]> {
  const { data, error } = await supabase.from('training_resources').select('*').order('title');
  if (error) throw error;
  return (data ?? []).map(mapTrainingResource);
}

export async function adminCreateTrainingResource(
  resource: TrainingResource & { id: string }
): Promise<TrainingResource> {
  const { data, error } = await supabase
    .from('training_resources')
    .insert({
      id: resource.id,
      title: resource.title,
      type: resource.type,
      description: resource.description,
      download_url: resource.downloadUrl ?? null,
      video_url: resource.videoUrl ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapTrainingResource(data);
}

export async function adminUpdateTrainingResource(
  id: string,
  resource: Partial<TrainingResource>
): Promise<TrainingResource> {
  const { data, error } = await supabase
    .from('training_resources')
    .update({
      ...(resource.title !== undefined && { title: resource.title }),
      ...(resource.type !== undefined && { type: resource.type }),
      ...(resource.description !== undefined && { description: resource.description }),
      ...(resource.downloadUrl !== undefined && { download_url: resource.downloadUrl }),
      ...(resource.videoUrl !== undefined && { video_url: resource.videoUrl }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapTrainingResource(data);
}

export async function adminDeleteTrainingResource(id: string): Promise<void> {
  const { error } = await supabase.from('training_resources').delete().eq('id', id);
  if (error) throw error;
}

// Team members
export async function adminFetchTeamMembers(): Promise<TeamMember[]> {
  const { data, error } = await supabase.from('team_members').select('*').order('name');
  if (error) throw error;
  return (data ?? []).map(mapTeamMember);
}

export async function adminCreateTeamMember(
  member: TeamMember & { id: string }
): Promise<TeamMember> {
  const { data, error } = await supabase
    .from('team_members')
    .insert({
      id: member.id,
      name: member.name,
      title: member.title,
      bio: member.bio,
      image: member.image,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapTeamMember(data);
}

export async function adminUpdateTeamMember(
  id: string,
  member: Partial<TeamMember>
): Promise<TeamMember> {
  const { data, error } = await supabase
    .from('team_members')
    .update({
      ...(member.name !== undefined && { name: member.name }),
      ...(member.title !== undefined && { title: member.title }),
      ...(member.bio !== undefined && { bio: member.bio }),
      ...(member.image !== undefined && { image: member.image }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapTeamMember(data);
}

export async function adminDeleteTeamMember(id: string): Promise<void> {
  const { error } = await supabase.from('team_members').delete().eq('id', id);
  if (error) throw error;
}

// Contact messages
export async function adminFetchContactMessages(): Promise<AdminContactMessage[]> {
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    subject: row.subject as string,
    message: row.message as string,
    createdAt: row.created_at as string,
  }));
}

// Orders
export async function adminFetchOrders(): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(quantity, unit_price, books(title))')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    userId: row.user_id as string,
    totalAmount: Number(row.total_amount),
    paymentMethod: row.payment_method as string,
    status: row.status as string,
    createdAt: row.created_at as string,
    items: ((row.order_items as Array<Record<string, unknown>>) ?? []).map((item) => ({
      bookTitle: (item.books as { title?: string })?.title ?? 'Book',
      quantity: item.quantity as number,
      unitPrice: Number(item.unit_price),
    })),
  }));
}

export async function adminUpdateOrderStatus(id: string, status: string): Promise<void> {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) throw error;
}

export const emptyTrainingEventForm = (): Omit<TrainingEvent, 'isRegistered'> & { id: string } => ({
  id: '',
  title: '',
  type: 'webinar',
  date: new Date().toISOString().split('T')[0],
  time: '10:00 AM - 11:30 AM',
  location: 'online',
  description: '',
});

export const emptyTrainingResourceForm = (): TrainingResource & { id: string } => ({
  id: '',
  title: '',
  type: 'pdf',
  description: '',
  downloadUrl: '',
  videoUrl: '',
});

export const emptyTeamMemberForm = (): TeamMember & { id: string } => ({
  id: '',
  name: '',
  title: '',
  bio: '',
  image: 'https://picsum.photos/seed/team/300/300',
});

export interface AdminArticleForm {
  id: string;
  journalId: string;
  issueId: string;
  title: string;
  abstract: string;
  pageRange: string;
  doi: string;
  pdfUrl: string;
  publishedDate: string;
  accessType: ArticleAccessType;
  price: number;
  allowDownload: boolean;
}

export const emptyArticleForm = (journalId: string): AdminArticleForm => ({
  id: '',
  journalId,
  issueId: `${journalId}-main`,
  title: '',
  abstract: '',
  pageRange: '1-10',
  doi: '',
  pdfUrl: '',
  publishedDate: new Date().toISOString().split('T')[0],
  accessType: 'open',
  price: 0,
  allowDownload: true,
});

function parseCommaList(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function authorsFromText(text: string): Author[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, institution = ''] = line.split('|').map((p) => p.trim());
      return { name, institution };
    });
}

function authorsToText(authors: Author[]) {
  return authors.map((a) => (a.institution ? `${a.name} | ${a.institution}` : a.name)).join('\n');
}

export async function adminFetchArticlesByJournal(journalId: string): Promise<Article[]> {
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('journal_id', journalId)
    .order('published_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapArticle);
}

async function ensureDefaultIssue(journalId: string): Promise<string> {
  const issueId = `${journalId}-main`;
  const { data } = await supabase.from('issues').select('id').eq('id', issueId).maybeSingle();
  if (data) return issueId;

  const { data: journal } = await supabase.from('journals').select('cover_image').eq('id', journalId).single();
  const { error } = await supabase.from('issues').insert({
    id: issueId,
    journal_id: journalId,
    volume: 1,
    issue_number: 1,
    year: new Date().getFullYear(),
    cover_image: (journal?.cover_image as string) ?? 'https://picsum.photos/seed/issue/400/520',
    season: 'General',
  });
  if (error) throw error;
  return issueId;
}

export async function adminCreateArticle(
  form: AdminArticleForm,
  authorsText: string,
  keywordsText: string
): Promise<Article> {
  const issueId = await ensureDefaultIssue(form.journalId);
  const { data, error } = await supabase
    .from('articles')
    .insert({
      id: form.id,
      journal_id: form.journalId,
      issue_id: issueId,
      title: form.title,
      authors: authorsFromText(authorsText),
      abstract: form.abstract,
      keywords: parseCommaList(keywordsText),
      page_range: form.pageRange,
      doi: form.doi || null,
      pdf_url: form.pdfUrl,
      published_date: form.publishedDate,
      access_type: form.accessType,
      price: form.price,
      allow_download: form.allowDownload,
    })
    .select('*')
    .single();
  if (error) throw error;
  return mapArticle(data);
}

export async function adminUpdateArticle(
  id: string,
  form: Partial<AdminArticleForm>,
  authorsText?: string,
  keywordsText?: string
): Promise<Article> {
  const { data, error } = await supabase
    .from('articles')
    .update({
      ...(form.title !== undefined && { title: form.title }),
      ...(form.abstract !== undefined && { abstract: form.abstract }),
      ...(form.pageRange !== undefined && { page_range: form.pageRange }),
      ...(form.doi !== undefined && { doi: form.doi || null }),
      ...(form.pdfUrl !== undefined && { pdf_url: form.pdfUrl }),
      ...(form.publishedDate !== undefined && { published_date: form.publishedDate }),
      ...(form.accessType !== undefined && { access_type: form.accessType }),
      ...(form.price !== undefined && { price: form.price }),
      ...(form.allowDownload !== undefined && { allow_download: form.allowDownload }),
      ...(authorsText !== undefined && { authors: authorsFromText(authorsText) }),
      ...(keywordsText !== undefined && { keywords: parseCommaList(keywordsText) }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return mapArticle(data);
}

export async function adminDeleteArticle(id: string): Promise<void> {
  const { error } = await supabase.from('articles').delete().eq('id', id);
  if (error) throw error;
}

export { authorsToText };
