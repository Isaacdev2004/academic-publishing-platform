import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import {
  AccessType,
  Article,
  Book,
  Discipline,
  Issue,
  Journal,
  NewsPost,
  PublicationType,
  TeamMember,
  TrainingEvent,
  TrainingResource,
} from '../types';
import { fetchAllContent } from '../services/contentService';

interface ContentContextType {
  journals: Journal[];
  issues: Issue[];
  articles: Article[];
  books: Book[];
  trainingEvents: TrainingEvent[];
  trainingResources: TrainingResource[];
  newsPosts: NewsPost[];
  teamMembers: TeamMember[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getJournalsByDiscipline: (discipline: Discipline) => Journal[];
  getJournalsByPublicationType: (type: PublicationType) => Journal[];
  getJournalsByAccessType: (type: AccessType) => Journal[];
  getIssuesByJournal: (journalId: string) => Issue[];
  getArticlesByIssue: (issueId: string) => Article[];
  getArticlesByJournal: (journalId: string) => Article[];
  searchJournals: (query: string) => Journal[];
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

export const useContent = () => {
  const context = useContext(ContentContext);
  if (!context) {
    throw new Error('useContent must be used within a ContentProvider');
  }
  return context;
};

export const ContentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [journals, setJournals] = useState<Journal[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [trainingEvents, setTrainingEvents] = useState<TrainingEvent[]>([]);
  const [trainingResources, setTrainingResources] = useState<TrainingResource[]>([]);
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadContent = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAllContent();
      setJournals(data.journals);
      setIssues(data.issues);
      setArticles(data.articles);
      setBooks(data.books);
      setTrainingEvents(data.trainingEvents);
      setTrainingResources(data.trainingResources);
      setNewsPosts(data.newsPosts);
      setTeamMembers(data.teamMembers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load content');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const helpers = useMemo(
    () => ({
      getJournalsByDiscipline: (discipline: Discipline) =>
        journals.filter((j) => j.discipline === discipline),
      getJournalsByPublicationType: (type: PublicationType) =>
        journals.filter((j) => j.publicationType === type),
      getJournalsByAccessType: (type: AccessType) =>
        journals.filter((j) => j.accessType === type),
      getIssuesByJournal: (journalId: string) =>
        issues.filter((i) => i.journalId === journalId),
      getArticlesByIssue: (issueId: string) =>
        articles.filter((a) => a.issueId === issueId),
      getArticlesByJournal: (journalId: string) =>
        articles.filter((a) => a.journalId === journalId),
      searchJournals: (query: string) => {
        const lowerQuery = query.toLowerCase();
        return journals.filter(
          (j) =>
            j.title.toLowerCase().includes(lowerQuery) ||
            j.description.toLowerCase().includes(lowerQuery) ||
            j.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
        );
      },
    }),
    [journals, issues, articles]
  );

  return (
    <ContentContext.Provider
      value={{
        journals,
        issues,
        articles,
        books,
        trainingEvents,
        trainingResources,
        newsPosts,
        teamMembers,
        isLoading,
        error,
        refresh: loadContent,
        ...helpers,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
};
