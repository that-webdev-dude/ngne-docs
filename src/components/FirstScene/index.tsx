import useBaseUrl from "@docusaurus/useBaseUrl";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { FirstSceneGame } from "../../../examples/first-scene/scene";
import styles from "./styles.module.css";

type State = "checking" | "idle" | "starting" | "running" | "stopping" | "unavailable" | "error";

/** Fired on window at every state change, and with `released` once the scene's resources are freed. */
export const SCENE_EVENT = "ngne-docs:scene";

function announce(state: State | "released"): void {
  window.dispatchEvent(new CustomEvent(SCENE_EVENT, { detail: { state } }));
}

const STATUS: Record<State, string> = {
  checking: "The interactive scene needs JavaScript and WebGPU.",
  idle: "The scene is stopped. Press Start to run it.",
  starting: "Starting the scene…",
  running: "The scene is running. The arrow keys steer the square while the canvas has focus.",
  stopping: "Stopping the scene…",
  unavailable: "WebGPU is not available in this browser, so the scene cannot run. The image shows what it draws.",
  error: "The scene could not start. The message below says why.",
};

function describe(error: unknown): string {
  if (error instanceof AggregateError) return [error.message, ...error.errors.map(describe)].join("\n");
  if (error instanceof Error) return error.message + (error.cause ? `\n${describe(error.cause)}` : "");
  return String(error);
}

async function webgpuAvailable(): Promise<boolean> {
  if (!("gpu" in navigator) || !navigator.gpu) return false;
  try {
    return (await navigator.gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

export default function FirstScene(): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  const app = useRef<FirstSceneGame | undefined>(undefined);
  const mounted = useRef(true);
  const [state, setState] = useState<State>("checking");
  const [message, setMessage] = useState("");
  const fallback = useBaseUrl("/img/first-scene-fallback.svg");

  const change = useCallback((next: State) => {
    if (!mounted.current) return;
    setState(next);
    announce(next);
  }, []);

  const release = useCallback(async () => {
    const running = app.current;
    app.current = undefined;
    if (!running) return;
    await running.dispose();
    announce("released");
  }, []);

  useEffect(() => {
    mounted.current = true;
    // Asks for an adapter only, not a device: the scene itself starts on request.
    void webgpuAvailable().then((available) => change(available ? "idle" : "unavailable"));
    return () => {
      mounted.current = false;
      void release();
    };
  }, [change, release]);

  const start = useCallback(async () => {
    if (!canvas.current) return;
    setMessage("");
    change("starting");
    if (!(await webgpuAvailable())) {
      change("unavailable");
      return;
    }
    try {
      const { startFirstScene } = await import("../../../examples/first-scene/scene");
      const started = await startFirstScene(canvas.current, (error) => setMessage(describe(error)));
      app.current = started;
      if (!mounted.current) {
        await release();
        return;
      }
      change("running");
      canvas.current.focus();
    } catch (error) {
      setMessage(describe(error));
      change("error");
    }
  }, [change, release]);

  const stop = useCallback(async () => {
    change("stopping");
    await release();
    change("idle");
  }, [change, release]);

  const unsupported = state === "checking" || state === "unavailable";
  return (
    <section className={styles.scene} aria-labelledby="first-scene-heading">
      <h2 id="first-scene-heading">Run the scene</h2>
      {unsupported ? (
        <figure className={styles.figure}>
          <img
            src={fallback}
            width={640}
            height={360}
            alt="A dark canvas with a small turquoise square in the middle, drawn by the example scene."
          />
          <figcaption>{STATUS[state]}</figcaption>
        </figure>
      ) : (
        <>
          <canvas
            ref={canvas}
            className={styles.canvas}
            tabIndex={state === "running" ? 0 : -1}
            aria-label="Example scene: a turquoise square drifting across a dark canvas. The arrow keys steer it."
          />
          <div className={styles.controls}>
            <button
              type="button"
              className="button button--primary"
              onClick={() => void start()}
              disabled={state !== "idle" && state !== "error"}
            >
              Start
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => void stop()}
              disabled={state !== "running"}
            >
              Stop
            </button>
          </div>
          <p role="status">{STATUS[state]}</p>
        </>
      )}
      <pre role="alert" className={message ? styles.alert : styles.empty}>
        {message}
      </pre>
    </section>
  );
}
