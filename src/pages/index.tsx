import Link from "@docusaurus/Link";
import Layout from "@theme/Layout";
import type { ReactNode } from "react";
import suite from "@site/static/suite.json";
import styles from "./index.module.css";

type Product = (typeof suite.products)[number];

/** What kind of product it is, in the words a visitor would use to choose. */
function kind(product: Product): string {
  if (product.package) return "Engine · TypeScript package";
  if (product.app) return "Editor · browser app";
  return "Product";
}

/** The product's actions, most useful first: its docs on this site, then the app or package, then the source. */
function actions(product: Product): { label: string; to: string; primary: boolean }[] {
  const list: { label: string; to: string; primary: boolean }[] = [];
  if (product.route) list.push({ label: "Read the docs", to: product.route, primary: true });
  if (product.app) list.push({ label: "Open the app", to: product.app, primary: !product.route });
  if (product.package) list.push({ label: "npm package", to: product.package, primary: false });
  list.push({ label: "Source", to: product.source, primary: false });
  return list;
}

const EXAMPLES = [
  {
    to: "/examples/first-scene",
    title: "Example scene",
    text: "A minimal scene that runs in the browser with WebGPU.",
  },
  {
    to: "/examples/sprite-on-map",
    title: "Sprite on a map",
    text: "A sprite and a map exported by the two editors, drawn together in one scene.",
  },
];

export default function Home(): ReactNode {
  return (
    <Layout title="Home" description="Documentation for the NGNE engine and editors">
      <main className={styles.home}>
        <header className={styles.hero}>
          <div className="container">
            <h1 className={styles.title}>NGNE Docs</h1>
            <p className={styles.lead}>
              Documentation for <code>@ngne/core</code>, a TypeScript engine for retro 2D games, and for the two
              browser editors that make its sprites and maps.
            </p>
          </div>
        </header>

        <section className="container" aria-labelledby="products-heading">
          <h2 id="products-heading" className={styles.sectionTitle}>
            Choose a product
          </h2>
          <ul className={styles.products}>
            {suite.products.map((product) => (
              <li key={product.id} className={styles.product}>
                <p className={styles.kind}>{kind(product)}</p>
                <h3 className={styles.productName}>{product.name}</h3>
                <p className={styles.description}>{product.description}</p>
                <ul className={styles.actions} aria-label={`${product.name} links`}>
                  {actions(product).map((action) => (
                    <li key={action.label}>
                      <Link
                        to={action.to}
                        className={action.primary ? "button button--primary" : "button button--secondary button--outline"}
                      >
                        {action.label}
                        <span className="ngne-visually-hidden">: {product.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="container" aria-labelledby="examples-heading">
          <h2 id="examples-heading" className={styles.sectionTitle}>
            See it run
          </h2>
          <ul className={styles.examples}>
            {EXAMPLES.map((example) => (
              <li key={example.to}>
                <Link to={example.to} className={styles.example}>
                  <span className={styles.exampleTitle}>{example.title}</span>
                  <span className={styles.exampleText}>{example.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
