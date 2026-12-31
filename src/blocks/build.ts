import * as Blockly from 'blockly/core';
import { programs } from '../content/programs';
import type { Lang } from '../model/types';
import { prepare } from './define';
import { arduino } from './generate';
import type { Blocks } from './samples';

/** ბლოკებიდან კოდი ეკრანის გარეშე: საიტის აწყობისას და ტესტებში გვჭირდება. */
export function codeOf(blocks: Blocks): string { prepare(); const ws = new Blockly.Workspace(); try { Blockly.serialization.workspaces.load(blocks, ws); return arduino.program(ws); } finally { ws.dispose(); } }
/** სტატიების ყველა პროგრამა, რომელიც უშეცდომოდ უნდა ითარგმნოს: სახელი, ენა და კოდი. */
export const everyProgram = (): [name: string, lang: Lang, code: string][] => Object.entries(programs).flatMap(([name, p]) => (p.broken ? [] : [[name, p.lang ?? 'ino', p.code] as [string, Lang, string], ...(p.blocks ? [[`${name}, ბლოკები`, 'ino', codeOf(p.blocks)] as [string, Lang, string]] : [])]));
