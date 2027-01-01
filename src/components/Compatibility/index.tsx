// The Compatibility page's facts, read from the pin manifest. src/build/compatibility.test.ts checks them.
import Link from "@docusaurus/Link";
import { Fragment, type ReactNode } from "react";
import type { CombinationPin } from "@site/src/build/pins";
import pins from "@site/src/data/pins.json";
import suite from "@site/static/suite.json";

// JSON gives every status as a plain string.
const combinations = pins.combinations as CombinationPin[];

function productName(id: string): string {
  const product = suite.products.find((entry) => entry.id === id);
  if (!product) throw new Error(`static/suite.json has no product "${id}"`);
  return product.name;
}

/** The `@ngne/core` versions an editor's guide says its export supports, linked to that statement. */
export function SupportedEngines({ editor }: Readonly<{ editor: string }>): ReactNode {
  const pin = pins.editors.find((entry) => entry.id === editor);
  if (!pin) throw new Error(`src/data/pins.json has no editor "${editor}"`);
  const { engine, section } = pin.supports;
  return <Link to={`/${editor}/guide#${section}`}>{new Intl.ListFormat("en-GB").format(engine)}</Link>;
}

/** What a combination's status rests on. */
function Evidence({ combination }: Readonly<{ combination: CombinationPin }>): ReactNode {
  if (combination.failure) return combination.failure;
  const run = pins.runs.find((entry) => entry.id === combination.run);
  if (!run) return "Not run by this site";
  return (
    <>
      Compiled and built on every change. Drawn on {run.date} in {run.browser} on {run.system}, {run.graphics}
    </>
  );
}

/** The exports of a combination, each with its editor's release and its format. */
function Exports({ of }: Readonly<{ of: CombinationPin["exports"] }>): ReactNode {
  return of.map(({ editor, release, format }, index) => (
    <Fragment key={editor}>
      {index > 0 && (
        <>
          {" and"}
          <br />
        </>
      )}
      {productName(editor)} {release}, <code>{format.name}</code> {format.version}
    </Fragment>
  ));
}

/** One row for each combination in the manifest. */
export function Combinations(): ReactNode {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Exported by, format and version</th>
          <th scope="col">
            <code>{pins.engine.package}</code>
          </th>
          <th scope="col">Status</th>
          <th scope="col">What was tested</th>
        </tr>
      </thead>
      <tbody>
        {combinations.map((combination) => {
          const { engine, exports, status } = combination;
          const editors = exports.map(({ editor, release }) => `${editor} ${release}`);
          return (
            <tr key={`${editors.join()} ${engine}`}>
              <td>
                <Exports of={exports} />
              </td>
              <td>{engine}</td>
              <td>{status === "verified" ? <strong>{status}</strong> : status}</td>
              <td>
                <Evidence combination={combination} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
