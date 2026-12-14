// Wraps the search plugin's SearchBar to keep keyboard focus where the user put it.
//
// When the search box gains focus, the plugin starts loading its index and, once the index has
// loaded, focuses the box again, even if the user has moved on since (by Tab, for example). On a
// slow connection that pulls a keyboard user back into the search box from wherever they went.
// This wrapper ignores such a late focus() call once the box has lost focus. Focusing the box by
// pointer, by Tab and by the plugin's keyboard shortcut works as before.
import type { WrapperProps } from "@docusaurus/types";
import SearchBar from "@theme-original/SearchBar";
import { useEffect, useRef, type ReactNode } from "react";

type Props = WrapperProps<typeof SearchBar>;

export default function SearchBarWrapper(props: Props): ReactNode {
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const input = root.current?.querySelector("input");
    if (!input) return;
    // True once the box has lost focus, until it gains focus again.
    let left = false;
    // True while a key event is being handled: the plugin's shortcut focuses the box from there.
    let keyEvent = false;
    const onFocus = () => (left = false);
    const onBlur = () => (left = true);
    const onKeyDown = () => {
      keyEvent = true;
      setTimeout(() => (keyEvent = false));
    };
    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    window.addEventListener("keydown", onKeyDown, true);
    input.focus = (options?: FocusOptions) => {
      if (left && !keyEvent) return;
      HTMLElement.prototype.focus.call(input, options);
    };
    return () => {
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
      window.removeEventListener("keydown", onKeyDown, true);
      Reflect.deleteProperty(input, "focus");
    };
  }, []);

  return (
    <span ref={root} style={{ display: "contents" }}>
      <SearchBar {...props} />
    </span>
  );
}
