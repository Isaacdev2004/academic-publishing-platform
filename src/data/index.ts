import { Discipline, PublicationType, AccessType } from '../types';

// Discipline labels
export const disciplineLabels: Record<Discipline, string> = {
  'theology-religious-studies': 'Theology & Religious Studies',
  'christian-education': 'Christian Education',
  'biblical-studies': 'Biblical Studies',
  'church-history-missions': 'Church History & Missions',
  'philosophy-ethics': 'Philosophy & Ethics',
  'social-sciences': 'Social Sciences',
  'education-pedagogy': 'Education & Pedagogy',
  'humanities': 'Humanities'
};

export const publicationTypeLabels: Record<PublicationType, string> = {
  'peer-reviewed': 'Peer-Reviewed Journal',
  'conference-proceedings': 'Conference Proceedings',
  'book-reviews': 'Book Reviews Journal',
  'occasional-papers': 'Occasional Papers / Working Papers',
  'thematic-issue': 'Thematic / Special Issue Journal'
};

export const accessTypeLabels: Record<AccessType, string> = {
  'open-access': 'Open Access',
  'subscription-access': 'Subscription Access'
};
