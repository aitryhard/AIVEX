import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CodeBlock from "../components/CodeBlock";
import type { UiSettings } from "../types";
import type { Components } from "react-markdown";

export function renderMarkdown(
  text: string,
  copyCode: (code: string) => void,
  copiedCode: string,
  uiSettings: UiSettings,
) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={
        {
          h1({ children }: { children: React.ReactNode }) {
            return (
              <h1 className="text-base font-bold mt-5 mb-3 text-white/95 leading-snug">
                {children}
              </h1>
            );
          },

          h2({ children }: { children: React.ReactNode }) {
            return (
              <h2 className="text-[15px] font-bold mt-4 mb-2.5 text-white/95 leading-snug">
                {children}
              </h2>
            );
          },

          h3({ children }: { children: React.ReactNode }) {
            return (
              <h3 className="text-sm font-semibold mt-4 mb-2 text-white/90 leading-snug">
                {children}
              </h3>
            );
          },

          ul({ children }: { children: React.ReactNode }) {
            return (
              <ul className="my-2 pl-5 space-y-1.5 list-disc [&_li]:pl-1">
                {children}
              </ul>
            );
          },

          ol({ children }: { children: React.ReactNode }) {
            return (
              <ol className="my-2 pl-5 space-y-1.5 list-decimal [&_li]:pl-1">
                {children}
              </ol>
            );
          },

          li({ children }: { children: React.ReactNode }) {
            return (
              <li className="leading-[20px] text-white/85 [&>p]:!my-0">
                {children}
              </li>
            );
          },

          blockquote({ children }: { children: React.ReactNode }) {
            return (
              <div className="my-3 pl-3 py-1.5 border-l-2 border-[#8B4DFF]/50 rounded-sm bg-white/[0.03] text-white/70 text-sm italic leading-[20px]">
                {children}
              </div>
            );
          },

          hr() {
            return <hr className="my-4 border-white/8" />;
          },

          table({ children }: { children: React.ReactNode }) {
            return (
              <div className="my-3 overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full border-collapse text-[12px]">
                  {children}
                </table>
              </div>
            );
          },

          thead({ children }: { children: React.ReactNode }) {
            return <thead className="bg-white/[0.04]">{children}</thead>;
          },

          th({ children }: { children: React.ReactNode }) {
            return (
              <th className="px-3 py-2 text-left font-semibold text-white/80">
                {children}
              </th>
            );
          },

          td({ children }: { children: React.ReactNode }) {
            return (
              <td className="px-3 py-2 border-t border-white/[0.06] text-white/70">
                {children}
              </td>
            );
          },

          strong({ children }: { children: React.ReactNode }) {
            return (
              <strong className="font-semibold text-white/95">
                {children}
              </strong>
            );
          },

          em({ children }: { children: React.ReactNode }) {
            return <em className="italic text-white/80">{children}</em>;
          },

          pre({ children }: { children: React.ReactNode }) {
            return <>{children}</>;
          },

          code({
            inline,
            className,
            children,
          }: {
            inline?: boolean;
            className?: string;
            children: React.ReactNode;
          }) {
            const match = /language-(\w+)/.exec(className || "");

            if (!inline && match) {
              const codeText = String(children).replace(/\n$/, "");

              return (
                <CodeBlock
                  language={match[1]}
                  codeText={codeText}
                  copiedCode={copiedCode}
                  copyCode={copyCode}
                  uiSettings={uiSettings}
                />
              );
            }

            return (
              <code className="px-1.5 py-0.5 rounded-md bg-white/10 text-white/90 text-[12.5px]">
                {children}
              </code>
            );
          },
        } as Partial<Components>
      }
    >
      {text}
    </ReactMarkdown>
  );
}
