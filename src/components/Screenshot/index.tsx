import useBaseUrl from "@docusaurus/useBaseUrl";
import { useCallback, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import styles from "./styles.module.css";

export interface ScreenshotProps {
  /** Image under static/, such as "/img/layouts/editor-export.svg". */
  src: string;
  alt: string;
  /** Natural size of the image, in pixels. */
  width: number;
  height: number;
  caption: ReactNode;
}

/**
 * A screenshot that can be enlarged. With JavaScript it opens in a dialog over the page, which
 * Escape or Close shuts, returning focus to the screenshot; without, the link opens the image.
 */
export default function Screenshot({ src, alt, width, height, caption }: Readonly<ScreenshotProps>): ReactNode {
  const url = useBaseUrl(src);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);

  const open = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    if (!dialog.current || typeof dialog.current.showModal !== "function") return;
    event.preventDefault();
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const restore = () => trigger.current?.focus();
    // A click on the backdrop, outside the dialog's content, closes it.
    const backdrop = (event: globalThis.MouseEvent) => {
      if (event.target === element) element.close();
    };
    element.addEventListener("close", restore);
    element.addEventListener("click", backdrop);
    return () => {
      element.removeEventListener("close", restore);
      element.removeEventListener("click", backdrop);
    };
  }, []);

  return (
    <figure className={styles.figure}>
      <a ref={trigger} href={url} className={styles.trigger} onClick={open}>
        <img src={url} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
        <span className={styles.hint} aria-hidden="true">
          Enlarge
        </span>
        <span className="ngne-visually-hidden">, enlarge the screenshot</span>
      </a>
      <figcaption className={styles.caption}>{caption}</figcaption>
      <dialog ref={dialog} className={styles.dialog} aria-label={`Enlarged screenshot: ${alt}`}>
        <form method="dialog" className={styles.bar}>
          <button type="submit" className="button button--secondary button--sm" autoFocus>
            Close
          </button>
          <span className={styles.keyHint}>
            or press <kbd>Esc</kbd>
          </span>
        </form>
        <div className={styles.viewport}>
          <img src={url} alt={alt} width={width} height={height} />
        </div>
      </dialog>
    </figure>
  );
}
