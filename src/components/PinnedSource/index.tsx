import type { ReactNode } from "react";
import pins from "@site/src/data/pins.json";

const PRODUCTS = [pins.engine, ...pins.editors];

export interface PinnedSourceProps {
  /** Product ID in pins.json. */
  product: string;
  /** Path of the file in the product's repository, with an optional `#anchor`. */
  path: string;
  children: ReactNode;
}

/** A link to a file of a product at the commit pins.json records, so it moves with the pin. */
export default function PinnedSource({ product, path, children }: Readonly<PinnedSourceProps>): ReactNode {
  const pin = PRODUCTS.find((entry) => entry.id === product);
  if (!pin) throw new Error(`src/data/pins.json has no product "${product}"`);
  return <a href={`${pin.repository}/blob/${pin.commit}/${path}`}>{children}</a>;
}
