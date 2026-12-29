import { useMemo, useState } from 'react';
import { buildTrace } from '../core/engine';
import type { Problem } from '../core/types';
import { leetcodeUrl } from '../problems';
import { STATEMENTS } from '../problems/statements';

const OPEN_KEY = 'algosim.statementOpen';

/** Renders `code` spans written in backticks. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
    </>
  );
}

/** The full English statement of the problem, with examples computed by the reference solution. */
export function ProblemStatement({ problem }: { problem: Problem }) {
  const st = STATEMENTS[problem.id];
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(OPEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const examples = useMemo(
    () =>
      problem.examples.map((ex) => {
        const trace = buildTrace(problem, ex);
        return { input: problem.formatInput(ex), output: problem.result(trace[trace.length - 1].state).en };
      }),
    [problem],
  );
  if (!st) return null;
  const signature = problem.code.split('\n').find((l) => /^\s*(def|class) /.test(l))?.trim();

  const toggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const now = e.currentTarget.open;
    setOpen(now);
    try {
      localStorage.setItem(OPEN_KEY, now ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  return (
    <details className="statement" open={open} onToggle={toggle} lang="en">
      <summary>📄 English problem statement</summary>
      <div className="statement-body">
        {st.text.split('\n\n').map((para, i) => (
          <p key={i}>
            <Rich text={para} />
          </p>
        ))}
        {signature && (
          <p className="statement-sig">
            <code>{signature}</code>
          </p>
        )}
        <h4>Examples</h4>
        <ol className="statement-examples">
          {examples.map((ex, i) => (
            <li key={i}>
              <div>
                <b>Input:</b> <code>{ex.input}</code>
              </div>
              <div>
                <b>Output:</b> {ex.output}
              </div>
            </li>
          ))}
        </ol>
        <h4>Constraints</h4>
        <ul className="statement-constraints">
          {st.constraints.map((c, i) => (
            <li key={i}>
              <Rich text={c} />
            </li>
          ))}
        </ul>
        {st.note && (
          <p className="statement-note">
            <b>Note:</b> <Rich text={st.note} />
          </p>
        )}
        <p className="statement-foot">
          Written in our own words, with the same requirements as the original.{' '}
          <a href={leetcodeUrl(problem)} target="_blank" rel="noreferrer">
            Read the original on LeetCode ↗
          </a>
        </p>
      </div>
    </details>
  );
}
