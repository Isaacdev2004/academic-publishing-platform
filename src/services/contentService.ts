import { supabase } from '../lib/supabase';
import {
  mapArticle,
  mapBook,
  mapIssue,
  mapJournal,
  mapNewsPost,
  mapTeamMember,
  mapTrainingEvent,
  mapTrainingResource,
} from '../lib/mappers';

export async function fetchAllContent() {
  const [
    journalsRes,
    issuesRes,
    articlesRes,
    booksRes,
    eventsRes,
    resourcesRes,
    newsRes,
    teamRes,
  ] = await Promise.all([
    supabase.from('journals').select('*').order('title'),
    supabase.from('issues').select('*').order('year', { ascending: false }),
    supabase.from('articles').select('*').order('published_date', { ascending: false }),
    supabase.from('books').select('*').order('title'),
    supabase.from('training_events').select('*').order('event_date'),
    supabase.from('training_resources').select('*').order('title'),
    supabase.from('news_posts').select('*').order('published_date', { ascending: false }),
    supabase.from('team_members').select('*').order('name'),
  ]);

  const errors = [
    journalsRes.error,
    issuesRes.error,
    articlesRes.error,
    booksRes.error,
    eventsRes.error,
    resourcesRes.error,
    newsRes.error,
    teamRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message ?? 'Failed to load content');
  }

  return {
    journals: (journalsRes.data ?? []).map(mapJournal),
    issues: (issuesRes.data ?? []).map(mapIssue),
    articles: (articlesRes.data ?? []).map(mapArticle),
    books: (booksRes.data ?? []).map(mapBook),
    trainingEvents: (eventsRes.data ?? []).map(mapTrainingEvent),
    trainingResources: (resourcesRes.data ?? []).map(mapTrainingResource),
    newsPosts: (newsRes.data ?? []).map(mapNewsPost),
    teamMembers: (teamRes.data ?? []).map(mapTeamMember),
  };
}
