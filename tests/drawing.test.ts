import { expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { compareDrawing, drawings } from '../src/content/schematics';
import type { Project } from '../src/model/types';

it.each(Object.entries(circuits) as [string, Project][])('სქემის ნახაზი დაფას ემთხვევა: %s', (id, p) => { const { drawing, board } = compareDrawing(p, drawings[id]); expect(drawing).toEqual(board); });
