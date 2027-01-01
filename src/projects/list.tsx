import type { ReactNode } from 'react';
import type { Question } from '../content/Article';
import { irrigation } from './Irrigation';

export interface ProjectEntry { id: string; /** სტატიები, რომლებიც წინასწარ უნდა წაიკითხოს. */ needs: string[]; lead: ReactNode; body: ReactNode; quiz: Question[] }
export const projects: ProjectEntry[] = [irrigation];
export const projectOf = (id?: string) => projects.find((p) => p.id === id);
