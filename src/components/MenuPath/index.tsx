import { Fragment, type ReactNode } from "react";
import styles from "./styles.module.css";

/** A menu path such as "File > Export > Sprite bundle", read aloud as "File, then Export, then …". */
export default function MenuPath({ path }: Readonly<{ path: string }>): ReactNode {
  const items = path.split(">").map((item) => item.trim());
  return (
    <span className={styles.path}>
      {items.map((item, index) => (
        <Fragment key={`${index}:${item}`}>
          {index > 0 && (
            <>
              <span className={styles.separator} aria-hidden="true">
                ›
              </span>
              <span className="ngne-visually-hidden">, then </span>
            </>
          )}
          <span className={styles.item}>{item}</span>
        </Fragment>
      ))}
    </span>
  );
}
