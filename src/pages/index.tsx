import Link from "@docusaurus/Link";
import Layout from "@theme/Layout";
import type { ReactNode } from "react";
import suite from "@site/static/suite.json";

export default function Home(): ReactNode {
  const documented = suite.products.filter((product) => product.route !== null);
  return (
    <Layout title="Home" description="Documentation for the NGNE engine and editors">
      <main className="container margin-vert--lg">
        <h1>NGNE Docs</h1>
        <p>Documentation for the NGNE engine and editors.</p>
        <ul>
          {documented.map((product) => (
            <li key={product.id}>
              <Link to={product.route!}>{product.name}</Link>: {product.description}
            </li>
          ))}
          <li>
            <Link to="/examples/first-scene">Example scene</Link>: a minimal scene that runs in the
            browser with WebGPU.
          </li>
          <li>
            <Link to="/examples/sprite-on-map">Sprite on a map</Link>: a sprite and a map exported by
            the two editors, drawn together in one scene.
          </li>
        </ul>
      </main>
    </Layout>
  );
}
