// SPDX-License-Identifier: MIT
// Shows errors in the page's alert area, so a problem is visible without opening the console.

/** The message of an error, followed by the messages of the errors that caused it. */
export function describeError(error: unknown): string {
  // A WebGPU error has a message, but it is not an `Error`.
  if (typeof error !== "object" || error === null || !("message" in error)) return String(error);
  const lines = [String(error.message)];
  if (error instanceof AggregateError) lines.push(...error.errors.map(describeError));
  if ("cause" in error && error.cause) lines.push(describeError(error.cause));
  return lines.join("\n");
}

/** Adds an error to the alert area, once. */
export function showError(error: unknown): void {
  // The engine also reports notices, such as dropped ticks: objects without a message.
  if (typeof error === "object" && error !== null && !("message" in error)) return;
  const alert = document.querySelector('[role="alert"]');
  const message = describeError(error);
  if (!alert || alert.textContent.includes(message)) return;
  alert.append(alert.textContent ? `\n${message}` : message);
}
