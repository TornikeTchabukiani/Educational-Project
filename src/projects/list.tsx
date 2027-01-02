import type { ReactNode } from 'react';
import type { Question } from '../content/Article';
import { irrigation } from './Irrigation';
import { arm } from './ArmArticle';
import { tower } from './TowerArticle';

export interface ProjectEntry { id: string; /** სტატიები, რომლებიც წინასწარ უნდა წაიკითხოს. */ needs: string[]; lead: ReactNode; body: ReactNode; quiz: Question[] }
export const projects: ProjectEntry[] = [irrigation, tower, arm];
export const projectOf = (id?: string) => projects.find((p) => p.id === id);
