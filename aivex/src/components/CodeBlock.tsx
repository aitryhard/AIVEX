import { lazy, Suspense, type CSSProperties } from "react";
import { Check, Copy } from "lucide-react";
import { formatLanguageName } from "../utils/formatLanguageName";
import type { UiSettings } from "../types";

type HighlighterProps = {
  language: string;
  PreTag: string;
  customStyle: CSSProperties;
  codeTagProps: { style: CSSProperties };
  children: string;
};

const Highlighter = lazy(async () => {
  const [{ Prism }, { oneDark }] = await Promise.all([
    import("react-syntax-highlighter"),
    import("react-syntax-highlighter/dist/esm/styles/prism"),
  ]);
  const Component = Prism as unknown as React.ComponentType<
    HighlighterProps & { style: unknown }
  >;

  return {
    default: (props: HighlighterProps) => (
      <Component {...props} style={oneDark} />
    ),
  };
});

export default function CodeBlock({
  language,
  codeText,
  copiedCode,
  copyCode,
  uiSettings,
}: {
  language: string;
  codeText: string;
  copiedCode: string;
  copyCode: (code: string) => void;
  uiSettings: UiSettings;
}) {
  return (
    <div
      className="my-4 overflow-hidden rounded-2xl border border-white/10 shadow-[0_12px_35px_rgba(0,0,0,0.35)] backdrop-blur-2xl"
      style={{
        background: `${uiSettings.panelColor}88`,
        borderColor: `${uiSettings.userColor}18`,
      }}
    >
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <div className="relative w-2.5 h-2.5 opacity-70 shrink-0 mt-[1px]">
            <div className="absolute inset-0 border border-white rotate-45 rounded-[1px]" />
            <div className="absolute inset-[2px] bg-white rotate-45 rounded-[1px]" />
          </div>

          <span className="text-[13px] text-white/90 font-semibold tracking-[0.02em] ml-1">
            {formatLanguageName(language)}
          </span>
        </div>

        <button
          onClick={() => copyCode(codeText)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-white/35 hover:text-white/80 hover:bg-white/10 transition"
          title={copiedCode === codeText ? "Скопировано" : "Копировать"}
        >
          {copiedCode === codeText ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>

      <Suspense
        fallback={
          <pre
            className="m-0 px-4 py-3.5 text-[12px] text-white/70 overflow-x-auto"
            style={{ background: "rgba(0,0,0,0.12)" }}
          >
            <code>{codeText}</code>
          </pre>
        }
      >
        <Highlighter
          language={language}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: "14px 16px 16px",
            background: "rgba(0,0,0,0.12)",
            fontSize: "12px",
            borderRadius: 0,
          }}
          codeTagProps={{ style: { background: "rgba(0,0,0,0.12)" } }}
        >
          {codeText}
        </Highlighter>
      </Suspense>
    </div>
  );
}
