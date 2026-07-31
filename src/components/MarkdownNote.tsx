'use client';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Render todo `notes` (raw markdown) with GitHub-flavored Markdown.
 *
 * Task-list semantics: the markdown source is the source of truth.
 * Clicking a `- [ ]` / `- [x]` checkbox in the rendered preview rewrites
 * the matching line in the source string and hands the new text back to
 * the parent via `onChangeSource`. No schema change: the existing
 * `notes` column carries everything.
 */
export function MarkdownNote({
  source,
  onChangeSource,
  done,
}: {
  source: string;
  onChangeSource: (next: string) => void;
  done: boolean;
}) {
  // Each checkbox's click handler counts preceding `[data-task-ord]`
  // elements in DOM order to find its index, then flips the matching
  // task line in the source string. This sidesteps the "which render
  // is the DOM actually using" ambiguity of strict-mode double renders:
  // the DOM is the single source of truth at click time.
  const components: Components = {
    input: ({ type, checked }) => {
      if (type !== 'checkbox') {
        return <input type={type} readOnly />;
      }
      return (
        <input
          type="checkbox"
          checked={!!checked}
          // render-only control: we mutate the markdown source ourselves
          // instead of letting the browser toggle the underlying `checked`.
          readOnly
          data-task-ord=""
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const el = e.currentTarget;
            const all = Array.from(
              el.ownerDocument?.querySelectorAll('input[type=checkbox][data-task-ord]') ?? []
            );
            const ord = all.indexOf(el);
            if (ord < 0) return;
            const next = toggleTaskLine(source, ord);
            if (next !== source) onChangeSource(next);
          }}
          className="m-0 mr-1 align-middle cursor-pointer accent-pixel-green"
        />
      );
    },
    p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0">{children}</p>,
    ul: ({ children }) => <ul className="my-1 ml-4 list-disc first:mt-0 last:mb-0">{children}</ul>,
    ol: ({ children }) => <ol className="my-1 ml-4 list-decimal first:mt-0 last:mb-0">{children}</ol>,
    li: ({ children, node, ...rest }) => {
      const className = (node?.properties as { className?: string[] } | undefined)?.className;
      const isTask = Array.isArray(className) && className.includes('task-list-item');
      return (
        <li className={`my-0.5 ${isTask ? 'list-none -ml-4' : ''}`} {...rest}>
          {children}
        </li>
      );
    },
    a: ({ href, children }) => (
      <a href={href} target="_blank" rel="noreferrer noopener" className="text-pixel-blue-deep underline break-words">
        {children}
      </a>
    ),
    code: ({ children, className }) => {
      const isBlock = /language-/.test(className ?? '');
      return isBlock ? (
        <code className={`block whitespace-pre-wrap break-words ${className ?? ''}`}>{children}</code>
      ) : (
        <code className="px-1 py-px bg-pixel-bg/60 border border-pixel-ink/20 text-[13px] break-words">
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre className="my-1 p-2 bg-pixel-bg/40 border-2 border-pixel-ink/30 text-[13px] overflow-x-auto first:mt-0 last:mb-0">
        {children}
      </pre>
    ),
    h1: ({ children }) => <h1 className="text-[18px] font-bold mt-2 mb-1 first:mt-0">{children}</h1>,
    h2: ({ children }) => <h2 className="text-[17px] font-bold mt-2 mb-1 first:mt-0">{children}</h2>,
    h3: ({ children }) => <h3 className="text-[16px] font-bold mt-1.5 mb-0.5 first:mt-0">{children}</h3>,
    blockquote: ({ children }) => (
      <blockquote className="my-1 pl-2 border-l-[3px] border-pixel-ink/30 text-pixel-ink/80 first:mt-0 last:mb-0">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-2 border-pixel-ink/30" />,
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
  };

  return (
    <div
      className={`markdown-body text-[14px] leading-[1.45] text-pixel-ink/85 break-words ${done ? 'line-through text-pixel-ink/55' : ''}`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}

/**
 * Flip `- [ ]` ↔ `- [x]` on the nth task-list line of `src` (0-indexed
 * across all task lines in document order). Returns the original string
 * unchanged if the index is out of range — never throws.
 */
export function toggleTaskLine(src: string, taskIndex: number): string {
  const lines = src.split(/\r?\n/);
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*[-*+]\s+\[[ xX]\]\s+/.test(lines[i])) {
      if (seen === taskIndex) {
        lines[i] = lines[i].replace(/\[([ xX])\]/, (_m, ch: string) =>
          /[xX]/.test(ch) ? '[ ]' : '[x]'
        );
        return lines.join('\n');
      }
      seen++;
    }
  }
  return src;
}
