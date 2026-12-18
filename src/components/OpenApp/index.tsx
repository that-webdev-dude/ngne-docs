import Link from "@docusaurus/Link";
import type { ReactNode } from "react";
import suite from "@site/static/suite.json";

/** The link that opens an editor's deployed app, at the address suite.json gives. */
export default function OpenApp({ product }: Readonly<{ product: string }>): ReactNode {
  const editor = suite.products.find((entry) => entry.id === product);
  if (!editor?.app) throw new Error(`static/suite.json has no app for "${product}"`);
  return (
    <p>
      <Link to={editor.app} className="button button--primary button--lg">
        Open app
      </Link>
    </p>
  );
}
