import { SectionType } from '../types';

export interface TemplateSection {
  type: SectionType;
  content: Record<string, any>;
}

export interface ElectionTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail?: string;
  sections: TemplateSection[];
}

export const ELECTION_TEMPLATES: ElectionTemplate[] = [
  {
    id: 'professional',
    name: 'Professional Election',
    description: 'A comprehensive layout with hero banner, countdown, and FAQ. Best for official organizational votes.',
    sections: [
      { type: 'hero_banner', content: { title: '', subtitle: 'Official Voting Portal', overlay: true } },
      { type: 'countdown', content: { label: 'Voting Ends In' } },
      { type: 'description', content: { text: 'Your vote is essential for the future of our organization. Please review the candidates below and cast your vote securely.' } },
      { type: 'candidate_cards', content: { layout: 'grid' } },
      { type: 'vote_button', content: { text: 'Proceed to Vote', color: 'cyan' } },
      { type: 'faq', content: { items: [
        { question: 'Is my vote anonymous?', answer: 'Yes, your vote is encrypted and stored anonymously on our blockchain audit trail.' },
        { question: 'When will results be announced?', answer: 'Results will be visible to administrators immediately after the voting period ends.' }
      ] } },
    ]
  },
  {
    id: 'minimal',
    name: 'Minimal & Clean',
    description: 'Simple and direct. No distractions, just candidates and the voting button.',
    sections: [
      { type: 'title', content: { text: 'Cast Your Vote' } },
      { type: 'description', content: { text: 'Select your preferred candidate from the list below.' } },
      { type: 'candidate_cards', content: { layout: 'list' } },
      { type: 'vote_button', content: { text: 'Submit Vote', color: 'emerald' } },
    ]
  },
  {
    id: 'multimedia',
    name: 'Multimedia Showcase',
    description: 'Focuses on visual content. Ideal for elections where candidates have video manifestos.',
    sections: [
      { type: 'hero_banner', content: { title: '', subtitle: 'Watch & Vote', overlay: true } },
      { type: 'video', content: { title: 'Election Overview', url: '' } },
      { type: 'title', content: { text: 'Candidates' } },
      { type: 'candidate_cards', content: { layout: 'grid' } },
      { type: 'vote_button', content: { text: 'Vote Now', color: 'blue' } },
    ]
  }
];
