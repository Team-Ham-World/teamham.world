"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";

import {
  EditorCanvas,
  type EditorCanvasProps,
} from "./editor-canvas";
import type { SortableEditorCanvasProps } from "./sortable-editor-canvas";

/**
 * Server rendering and the editor's first client paint use the complete
 * explicit-control canvas. dnd-kit is requested only after the owner editor has
 * mounted, then replaces that fallback without changing the document order.
 *
 * Both canvases give a control the same id. Whoever is on one of them with the
 * keyboard when the swap happens stays on it; the element itself is a new one.
 */
export function EditorCanvasLazyDnd(props: SortableEditorCanvasProps) {
  const [EnhancedCanvas, setEnhancedCanvas] = useState<ComponentType<
    SortableEditorCanvasProps
  > | null>(null);
  const focusedId = useRef("");

  useEffect(() => {
    let active = true;
    void import("./sortable-editor-canvas").then((module) => {
      if (!active) return;
      focusedId.current = document.activeElement?.id ?? "";
      setEnhancedCanvas(() => module.SortableEditorCanvas);
    });
    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (!EnhancedCanvas || !focusedId.current) return;
    const control = document.getElementById(focusedId.current);
    if (control !== document.activeElement) {
      control?.focus({ preventScroll: true });
    }
  }, [EnhancedCanvas]);

  if (EnhancedCanvas) return <EnhancedCanvas {...props} />;

  const fallbackProps: EditorCanvasProps = {
    document: props.document,
    theme: props.theme,
    assetMetadata: props.assetMetadata,
    selection: props.selection,
    callbacks: props.callbacks,
    interactive: props.interactive,
    frameInvalid: props.frameInvalid,
    invalidBlockIds: props.invalidBlockIds,
  };
  return <EditorCanvas {...fallbackProps} />;
}
