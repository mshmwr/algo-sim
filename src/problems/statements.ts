import { STATEMENTS_A } from './statementsA';
import { STATEMENTS_B } from './statementsB';

/** A full English problem statement, written in our own words (not copied from LeetCode). */
export interface Statement {
  /** Paragraphs separated by blank lines; `code` spans in backticks. */
  text: string;
  constraints: string[];
  /** How this site's simulation differs from the original problem, if it does. */
  note?: string;
}

export const STATEMENTS: Record<string, Statement> = { ...STATEMENTS_A, ...STATEMENTS_B };
