import Link from "@docusaurus/Link";
import Layout from "@theme/Layout";
import type { ReactNode } from "react";
import Screenshot from "@site/src/components/Screenshot";
import suite from "@site/static/suite.json";
import styles from "./index.module.css";

type Product = (typeof suite.products)[number];

/** What kind of product it is, in the words a visitor would use to choose. */
function kind(product: Product): string {
  if (product.package) return "Engine · TypeScript package";
  if (product.app) return "Editor · browser app";
  return "Product";
}

interface Action {
  label: string;
  to: string;
}

/** The two actions under the lead, the primary first. */
const LEAD_ACTIONS: { primary: Action; secondary: Action } = {
  primary: { label: "Build your first project", to: "/get-started/first-project" },
  secondary: { label: "Explore examples", to: "/examples/first-scene" },
};

/** Each product's two first actions, by product ID. The primary defaults to the editor's app, from suite.json. */
const ACTIONS: Record<string, { primary: string; primaryTo?: string; secondary: Action }> = {
  engine: {
    primary: "Start a project",
    primaryTo: "/get-started/first-project",
    secondary: { label: "Run the first scene", to: "/examples/first-scene" },
  },
  "sprite-editor": {
    primary: "Open Sprite Editor",
    secondary: { label: "Create an animation", to: "/sprite-editor/first-sprite" },
  },
  "tilemap-editor": {
    primary: "Open Tilemap Editor",
    secondary: { label: "Build a map", to: "/tilemap-editor/first-tilemap" },
  },
};

function actions(product: Product): { primary: Action; secondary: Action } {
  const entry = ACTIONS[product.id];
  const to = entry?.primaryTo ?? product.app;
  if (!entry || !to) throw new Error(`The home page has no actions for "${product.id}"`);
  return { primary: { label: entry.primary, to }, secondary: entry.secondary };
}

interface PageLink {
  to: string;
  title: string;
  text: string;
}

const EXAMPLES: PageLink[] = [
  {
    to: "/examples/first-scene",
    title: "First scene",
    text: "A minimal scene that runs in the browser with WebGPU.",
  },
  {
    to: "/examples/controllable-sprite",
    title: "Controllable sprite",
    text: "A character that you move with the arrow keys, with the complete project to download.",
  },
  {
    to: "/examples/connected-project",
    title: "Connected project",
    text: "A character and a map exported by the two editors, in one small game to run and download.",
  },
];

const BEFORE_YOU_START: PageLink[] = [
  {
    to: "/get-started/is-ngne-right-for-me",
    title: "Is NGNE right for me?",
    text: "What each part provides, what you supply, and when to look elsewhere.",
  },
  {
    to: "/get-started/is-ngne-right-for-me#versions-and-stability",
    title: "Experimental status",
    text: "The engine is at 0.x: its APIs and behaviour may change between releases.",
  },
  {
    to: "/get-started/is-ngne-right-for-me#what-you-need",
    title: "Requirements",
    text: "The editors need the current stable Chrome or Edge on a desktop computer, with WebGPU. Building a game also needs Node.js 24 or newer.",
  },
];

function PageLinks({ links }: Readonly<{ links: PageLink[] }>): ReactNode {
  return (
    <ul className={styles.pageLinks}>
      {links.map((link) => (
        <li key={link.to}>
          <Link to={link.to} className={styles.pageLink}>
            <span className={styles.pageLinkTitle}>{link.title}</span>
            <span className={styles.pageLinkText}>{link.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProductCard({ product }: Readonly<{ product: Product }>): ReactNode {
  const { primary, secondary } = actions(product);
  return (
    <li className={styles.product}>
      <p className={styles.kind}>{kind(product)}</p>
      <h3 className={styles.productName}>{product.name}</h3>
      <p className={styles.description}>{product.description}</p>
      <ul className={styles.actions} aria-label={`${product.name} links`}>
        <li>
          <Link to={primary.to} className="button button--primary">
            {primary.label}
          </Link>
        </li>
        <li>
          <Link to={secondary.to} className={styles.secondary}>
            {secondary.label}
          </Link>
        </li>
      </ul>
    </li>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout title="Home" description="Documentation for the NGNE engine and editors">
      <main className={styles.home}>
        <header className={styles.hero}>
          <div className="container">
            <h1 className={styles.title}>Build retro 2D games with TypeScript</h1>
            <p className={styles.lead}>
              Draw sprites in NGNE Sprite Editor, build maps in NGNE Tilemap Editor, then use both in a game you
              write with the <code>@ngne/core</code> engine.
            </p>
            <ul className={styles.leadActions} aria-label="Start here">
              <li>
                <Link to={LEAD_ACTIONS.primary.to} className="button button--primary">
                  {LEAD_ACTIONS.primary.label}
                </Link>
              </li>
              <li>
                <Link to={LEAD_ACTIONS.secondary.to} className="button button--secondary button--outline">
                  {LEAD_ACTIONS.secondary.label}
                </Link>
              </li>
            </ul>
            <div className={styles.captures}>
              <Screenshot
                src="/img/first-sprite/character.png"
                width={1280}
                height={800}
                alt="NGNE Sprite Editor with the sample character on the canvas: a figure in a red hood with a dark outline. Drawing tools are on the left, the Colour, Palette and Preview panels on the right, and a timeline with two frames below."
                caption="The sample character in NGNE Sprite Editor."
              />
              <Screenshot
                src="/img/first-tilemap/sample-map.png"
                width={1280}
                height={800}
                alt="NGNE Tilemap Editor with the sample map: a path across grass, with trees and flowers around it, leads to a small shrine. Tools are on the left, the Maps, Layers and Properties panels on the right, and the tileset below."
                caption="The sample map in NGNE Tilemap Editor."
              />
            </div>
          </div>
        </header>

        <section className="container" aria-labelledby="products-heading">
          <h2 id="products-heading" className={styles.sectionTitle}>
            Choose a product
          </h2>
          <ul className={styles.products}>
            {suite.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </ul>
        </section>

        <section className="container" aria-labelledby="examples-heading">
          <h2 id="examples-heading" className={styles.sectionTitle}>
            See it run
          </h2>
          <PageLinks links={EXAMPLES} />
        </section>

        <section className="container" aria-labelledby="before-heading">
          <h2 id="before-heading" className={styles.sectionTitle}>
            Before you start
          </h2>
          <PageLinks links={BEFORE_YOU_START} />
        </section>
      </main>
    </Layout>
  );
}
