export enum SessionStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ERROR = 'ERROR'
}

export interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export interface Recommendation {
  component: string;
  model: string;
  reason: string;
}

export interface ConsultationSummary {
  useCase: 'gaming' | 'content creation' | 'general';
  recommendations: Recommendation[];
  email?: string;
  phone?: string;
}
