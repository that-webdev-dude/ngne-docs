import useBaseUrl from "@docusaurus/useBaseUrl";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./styles.module.css";

type State = "checking" | "idle" | "starting" | "running" | "stopping" | "unavailable" | "error";

/** Fired on window at every state change, and with `released` once the scene's resources are freed. */
export const SCENE_EVENT = "ngne-docs:scene";

function announce(state: State | "released"): void {
  window.dispatchEvent(new CustomEvent(SCENE_EVENT, { detail: { state } }));
}

/** A started example: the scene's resources are released by `dispose`. */
export interface RunningScene {
  dispose(): Promise<void>;
}

export interface ExampleSceneProps {
  /** `id` of the section heading. */
  headingId: string;
  /** Starts the scene on the canvas; load the example with a dynamic `import()` in here. */
  start(canvas: HTMLCanvasElement, diagnostic: (report: unknown) => void): Promise<RunningScene>;
  /** Accessible name of the canvas: what it shows and how to use it. */
  canvasLabel: string;
  /** Status text while the scene runs. */
  running: string;
  /** Static image shown without JavaScript or WebGPU, under static/. The canvas has its shape too. */
  fallback: { src: string; alt: string; /** In pixels; 640 × 360 by default. */ width?: number; height?: number };
}

const STATUS: Record<Exclude<State, "running">, string> = {
  checking: "The interactive scene needs JavaScript and WebGPU.",
  idle: "The scene is stopped. Press Start to run it.",
  starting: "Starting the scene…",
  stopping: "Stopping the scene…",
  unavailable: "WebGPU is not available in this browser, so the scene cannot run. The image shows what it draws.",
  error: "The scene could not start. The message below says why.",
};

/** An `Error`, or a WebGPU `GPUError`, which has a message but is not an `Error`. */
function hasMessage(report: unknown): report is { message: unknown } {
  return typeof report === "object" && report !== null && "message" in report;
}

/** The engine also reports notices that are not errors, such as `{ type: "overload", droppedTicks }`. */
function isNotice(report: unknown): boolean {
  return typeof report === "object" && report !== null && !hasMessage(report);
}

function describe(error: unknown): string {
  if (error instanceof AggregateError) return [error.message, ...error.errors.map(describe)].join("\n");
  if (error instanceof Error) return error.message + (error.cause ? `\n${describe(error.cause)}` : "");
  return String(hasMessage(error) ? error.message : error);
}

async function webgpuAvailable(): Promise<boolean> {
  if (!("gpu" in navigator) || !navigator.gpu) return false;
  try {
    return (await navigator.gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

/** An example scene that starts on request, stops on request or when the page goes, with a static fallback. */
export default function ExampleScene({ headingId, start, canvasLabel, running, fallback }: Readonly<ExampleSceneProps>): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  const app = useRef<RunningScene | undefined>(undefined);
  const mounted = useRef(true);
  const [state, setState] = useState<State>("checking");
  const [messages, setMessages] = useState<readonly string[]>([]);
  const fallbackSrc = useBaseUrl(fallback.src);
  const { width = 640, height = 360 } = fallback;
  const shape = { aspectRatio: `${width} / ${height}` };

  const change = useCallback((next: State) => {
    if (!mounted.current) return;
    setState(next);
    announce(next);
  }, []);

  /** Adds an error to the alert, below those already shown; one that is shown already is not repeated. */
  const showError = useCallback((error: unknown) => {
    const message = describe(error);
    setMessages((shown) => (shown.includes(message) ? shown : [...shown, message]));
  }, []);

  const release = useCallback(async () => {
    const started = app.current;
    app.current = undefined;
    if (!started) return;
    await started.dispose();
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

  const run = useCallback(async () => {
    if (!canvas.current) return;
    setMessages([]);
    change("starting");
    if (!(await webgpuAvailable())) {
      change("unavailable");
      return;
    }
    try {
      app.current = await start(canvas.current, (report) => {
        if (!isNotice(report)) showError(report);
      });
      if (!mounted.current) {
        await release();
        return;
      }
      change("running");
      canvas.current.focus();
    } catch (error) {
      showError(error);
      change("error");
    }
  }, [change, release, showError, start]);

  const stop = useCallback(async () => {
    change("stopping");
    await release();
    change("idle");
  }, [change, release]);

  const status = state === "running" ? running : STATUS[state];
  const unsupported = state === "checking" || state === "unavailable";
  return (
    <section className={styles.scene} aria-labelledby={headingId}>
      <h2 id={headingId}>Run the scene</h2>
      {unsupported ? (
        <figure className={styles.figure}>
          <img src={fallbackSrc} width={width} height={height} style={shape} alt={fallback.alt} />
          <figcaption>{status}</figcaption>
        </figure>
      ) : (
        <>
          <canvas
            ref={canvas}
            className={styles.canvas}
            style={shape}
            tabIndex={state === "running" ? 0 : -1}
            aria-label={canvasLabel}
          />
          <div className={styles.controls}>
            <button
              type="button"
              className="button button--primary"
              onClick={() => void run()}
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
          <p role="status">{status}</p>
        </>
      )}
      <pre role="alert" className={messages.length > 0 ? styles.alert : styles.empty}>
        {messages.join("\n")}
      </pre>
    </section>
  );
}
