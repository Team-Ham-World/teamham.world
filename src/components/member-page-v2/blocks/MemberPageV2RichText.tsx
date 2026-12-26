import type {
  RichTextBlock,
  RichTextBlockNode,
  RichTextDoc,
  RichTextHeading,
  RichTextMark,
  RichTextParagraph,
  RichTextStoredAlignment,
  RichTextText,
} from "@/lib/members/v2/document";

import { MemberPageV2Section, type MemberPageV2Measure } from "./MemberPageV2Section";
import styles from "./blocks.module.css";

const ALIGN_CLASS: Record<RichTextStoredAlignment, string> = {
  center: "text-center",
  right: "text-right",
};

function alignClass(
  node: RichTextParagraph | RichTextHeading,
): string | undefined {
  const align = node.attrs?.textAlign;
  return align ? ALIGN_CLASS[align] : undefined;
}

const TEXT_MEASURES: Record<
  NonNullable<RichTextBlock["variant"]> | "plain",
  MemberPageV2Measure | undefined
> = {
  plain: "reading",
  card: "medium",
  columns: undefined,
  notebook: "medium",
};

export function MemberPageV2RichText({ block }: { block: RichTextBlock }) {
  const variant = block.variant ?? "plain";
  const prose = (
    <div className={styles.prose} data-text={variant}>
      {renderRichTextDoc(block.content)}
    </div>
  );

  return (
    <MemberPageV2Section
      block={block}
      measure={TEXT_MEASURES[variant]}
      data-text-variant={variant}
    >
      {variant === "card" ? (
        <div className={styles.card}>{prose}</div>
      ) : variant === "notebook" ? (
        <div className={styles.notebook}>{prose}</div>
      ) : (
        prose
      )}
    </MemberPageV2Section>
  );
}

function renderRichTextDoc(doc: RichTextDoc): React.ReactNode {
  return doc.content.map((node, index) => renderBlockNode(node, index));
}

function renderBlockNode(node: RichTextBlockNode, key: React.Key): React.ReactNode {
  switch (node.type) {
    case "paragraph":
      return (
        <p key={key} className={alignClass(node)}>
          {node.content.map((text, idx) => renderTextNode(text, idx))}
        </p>
      );
    case "heading": {
      const Heading = node.attrs.level === 2 ? "h2" : "h3";
      const align = alignClass(node);
      return (
        <Heading
          key={key}
          className={align ? `font-display ${align}` : "font-display"}
        >
          {node.content.map((text, idx) => renderTextNode(text, idx))}
        </Heading>
      );
    }
    case "bulletList":
    case "orderedList": {
      const List = node.type === "bulletList" ? "ul" : "ol";
      return (
        <List key={key}>
          {node.content.map((item, idx) => (
            <li key={idx}>
              {item.content.map((blockNode, blockIdx) =>
                renderBlockNode(blockNode, blockIdx)
              )}
            </li>
          ))}
        </List>
      );
    }
    case "blockquote":
      return (
        <blockquote key={key}>
          {node.content.map((blockNode, idx) => renderBlockNode(blockNode, idx))}
        </blockquote>
      );
    default:
      return null;
  }
}

function renderTextNode(text: RichTextText, key: React.Key): React.ReactNode {
  if (!text.marks || text.marks.length === 0) {
    return <span key={key}>{text.text}</span>;
  }

  let content: React.ReactNode = text.text;

  // Apply marks in reverse order so they nest properly
  const sortedMarks = [...text.marks].reverse();
  for (const mark of sortedMarks) {
    content = applyMark(mark, content);
  }

  return <span key={key}>{content}</span>;
}

function applyMark(mark: RichTextMark, content: React.ReactNode): React.ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong className="font-bold text-ink">{content}</strong>;
    case "italic":
      return <em>{content}</em>;
    case "link":
      return (
        <a
          href={mark.attrs.href}
          rel="noopener noreferrer"
          className="ink-link"
        >
          {content}
        </a>
      );
    default:
      return content;
  }
}
