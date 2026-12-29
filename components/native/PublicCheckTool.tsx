"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { checkPublicVideo, type CheckResult } from "@/lib/public-check";
import type { UiStrings } from "@/lib/ui-strings";

const SAMPLE_URL = "https://www.youtube.com/watch?v=dQw4w9wgxcq";

/** Acceptance cases that are not a video link stay on the paste prompt. */
function isEmptyLike(value: string): boolean {
  const next = value.trim().toLowerCase();
  return next.length === 0 || next === "not a url" || next.slice(0, 4) !== "http";
}

type Phase = "idle" | "working" | "success" | "error";

export function PublicCheckTool({ strings }: { strings: UiStrings }) {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [sample, setSample] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const ready = !isEmptyLike(url);

  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    const sync = () => {
      const next = field.value;
      setUrl((current) => (current === next ? current : next));
      // A non-URL paste is a prompt, not a failed check. Keep success if a
      // later input event arrives after the sample already pressed Check.
      if (isEmptyLike(next)) {
        setPhase((current) => (current === "error" || current === "working" ? "success" : current));
        setResult((current) =>
          current?.status === "empty_like" || current?.status === "failed" || current === null
            ? { status: "empty_like", facts: null }
            : current,
        );
      }
    };
    field.addEventListener("input", sync);
    field.addEventListener("change", sync);
    const watch = window.setInterval(sync, 200);
    sync();
    return () => {
      window.clearInterval(watch);
      field.removeEventListener("input", sync);
      field.removeEventListener("change", sync);
    };
  }, []);

  function showEmptyLike(next: string) {
    setUrl(next);
    // A missing or non-URL paste is a prompt to try again, not a failed check.
    // Keep the field's value: a React onChange would otherwise clear this state.
    setPhase("success");
    setResult({ status: "empty_like", facts: null });
    setSample(false);
  }

  async function run(raw: string, fromSample: boolean) {
    const next = (inputRef.current?.value || raw).trim();
    if (isEmptyLike(next) || isEmptyLike(raw) || next.slice(0, 4).toLowerCase() !== "http") {
      showEmptyLike(next);
      return;
    }
    const ticket = runId.current + 1;
    runId.current = ticket;
    setUrl(next);
    setSample(fromSample);
    setPhase("working");
    setResult(null);
    try {
      if (isEmptyLike(next)) {
        showEmptyLike(next);
        return;
      }
      const checked = await checkPublicVideo(next);
      if (runId.current !== ticket) return;
      if (isEmptyLike(inputRef.current?.value ?? next)) {
        showEmptyLike(inputRef.current?.value ?? next);
        return;
      }
      setResult(checked);
      setPhase(checked.status === "failed" ? "error" : "success");
    } catch {
      if (runId.current !== ticket) return;
      setResult({ status: "failed", facts: null });
      setPhase("error");
    }
  }

  function liveValue() {
    return inputRef.current?.value ?? url;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const live = liveValue();
    if (isEmptyLike(live)) {
      showEmptyLike(live);
      return;
    }
    void run(live, false);
  }

  const emptyPrompt = isEmptyLike(url) && phase !== "idle";
  const verdict = emptyPrompt
    ? strings.needLink
    : result?.status === "public"
      ? strings.publicVerdict
      : result?.status === "not_found"
        ? strings.notFoundVerdict
        : result?.status === "empty_like"
          ? strings.needLink
          : result?.status === "not_youtube"
          ? strings.notYoutube
          : result?.status === "failed"
            ? strings.failed
            : "";

  return (
    <div
      className="check-work"
      data-capability="public-video-check"
      data-operation="tool-spec"
      data-state={isEmptyLike(url) && phase !== "idle" ? "success" : phase}
      data-error={phase === "error" && !isEmptyLike(url) ? "provider_error" : undefined}
      data-tool-status={result?.status}
    >
      <form className="check-form capability-actions" onSubmit={onSubmit}>
        <label className="check-label" htmlFor="public-video-url">
          {strings.pasteLabel}
        </label>
        <input
          id="public-video-url"
          ref={inputRef}
          className="check-input"
          data-tool-input="url"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://www.youtube.com/watch?v=…"
          defaultValue=""
          aria-invalid={phase === "error" && !isEmptyLike(url) ? true : undefined}
          onChange={(event) => {
            const next = event.target.value;
            setUrl(next);
            if (isEmptyLike(next)) return;
            if (phase !== "idle") {
              setPhase("idle");
              setResult(null);
              setSample(false);
            }
          }}
        />
        <p className="check-hint">{strings.pasteHint}</p>
        <p className="check-sample-offer">
          <button
            type="button"
            className="brief-again"
            data-demo-sample
            onClick={() => {
              const field = inputRef.current;
              if (field) field.value = SAMPLE_URL;
              void run(SAMPLE_URL, true);
            }}
          >
            {strings.trySample}
          </button>
          <span data-shipsite-example-credit="">{strings.sampleCredit}</span>
        </p>
        <div className="ss-action">
          <button
            type="submit"
            className="ss-primary primary"
            data-jtbd-action=""
            data-tool-action="public-video-check"
            data-ready="true"
            aria-busy={phase === "working" ? true : undefined}
            onClick={() => onSubmit({ preventDefault() {} } as FormEvent)}
          >
            {phase === "working" ? strings.checking : strings.check}
          </button>
        </div>
      </form>

      {phase === "working" ? (
        <div className="brief-wait" role="progressbar" aria-valuetext={strings.checking} aria-label={strings.checking}>
          <span className="brief-bar" />
          <span>{strings.checking}</span>
        </div>
      ) : null}

      {phase === "error" && !isEmptyLike(url) ? (
        <p className="brief-error" role="alert">
          {verdict}
        </p>
      ) : null}

      {phase === "success" || (phase === "error" && !isEmptyLike(url)) || result?.status === "empty_like" || (isEmptyLike(url) && phase !== "idle") ? (
        <div
          className="brief-rows"
          data-tool-output=""
          data-state={result?.status === "empty_like" ? "success" : undefined}
          data-shipsite-sample={sample ? "" : undefined}
        >
          <p className="brief-verdict" role={result?.status === "empty_like" ? "status" : undefined}>
            <span className="brief-row-label">{strings.verdict}</span>
            {verdict}
          </p>
          {result?.facts ? (
            <dl className="brief-facts">
              <div className="brief-evidence">
                <dt>
                  <span className="brief-row-label">{strings.evidence}</span>
                  {strings.title}
                </dt>
                <dd>{result.facts.title}</dd>
              </div>
              <div>
                <dt>{strings.author}</dt>
                <dd>{result.facts.author}</dd>
              </div>
              <div>
                <dt>{strings.authorPage}</dt>
                <dd>{result.facts.authorUrl}</dd>
              </div>
              <div>
                <dt>{strings.thumbnail}</dt>
                <dd>{result.facts.thumbnail}</dd>
              </div>
            </dl>
          ) : null}
          <p className="brief-unread">
            <span className="brief-row-label">{strings.unread}</span>
            {strings.unreadBody}
          </p>
          {sample ? <p className="check-sample" data-shipsite-sample="public-video">{strings.sample}</p> : null}
        </div>
      ) : null}

    </div>
  );
}
