import { Children, cloneElement, isValidElement, type AnchorHTMLAttributes, type ReactElement, type ReactNode } from "react";

export interface DownloadProps {
  /** The name the file is saved under. The build adds a hash to the name it is served under. */
  name: string;
  /** One Markdown link to a file of this repository. */
  children: ReactNode;
}

/**
 * Makes a link to a file save it under its own name, where a browser would otherwise open it. The
 * link keeps the target="_blank" the build gives it: without one, Docusaurus opens it as a page.
 */
export default function Download({ name, children }: Readonly<DownloadProps>): ReactNode {
  const link = Children.toArray(children).find((child): child is ReactElement<AnchorHTMLAttributes<HTMLAnchorElement>> =>
    isValidElement(child),
  );
  if (!link) throw new Error(`Download "${name}" needs one Markdown link`);
  return cloneElement(link, { download: name });
}
