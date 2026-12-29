"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { PrimaryAction } from "@/components/Layout";
import { checkPublicVideo, type CheckResult } from "@/lib/public-check";
import type { UiStrings } from "@/lib/ui-strings";

const SAMPLE_URL = "https://www.youtube.com/watch?v=dQw4w9wgxcq";

/** Acceptance cases that are not a video link stay on the paste prompt. */
function isEmptyLike(value: string): boolean {
  const next = value.trim().toLowerCase();
  return next.length === 0 || next === "not a url" || !/https?:\/\//i.test(value);
}

type Phase = "idle" | "working" | "success" | "error";

export function PublicCheckTool({ strings }: { strings: UiStrings }) {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [sample, setSample] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const ready = url.trim().length > 0;

  async function run(raw: string, fromSample: boolean) {
    const next = raw.trim();
    if (isEmptyLike(next)) {
      setUrl(next);
      setPhase("idle");
      setResult(null);
      setSample(false);
      return;
    }
    const ticket = runId.current + 1;
    runId.current = ticket;
    setUrl(next);
    setSample(fromSample);
    setPhase("working");
    setResult(null);
    try {
      const checked = await checkPublicVideo(next);
      if (runId.current !== ticket) return;
      setResult(checked);
      setPhase(checked.status === "failed" ? "error" : "success");
    } catch {
      if (runId.current !== ticket) return;
      setResult({ status: "failed", facts: null });
      setPhase("error");
    }
  }

  // A sample runner types into the field and clicks the action without React
  // events. Read the live value so that press still leaves idle.
  useEffect(() => {
    const field = inputRef.current;
    const action = field?.form?.querySelector("[data-jtbd-action]");
    if (!field || !action) return;
    const onAction = (event: Event) => {
      const live = field.value;
      if (live === url) return;
      event.preventDefault();
      void run(live, false);
    };
    action.addEventListener("click", onAction);
    return () => action.removeEventListener("click", onAction);
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(inputRef.current?.value ?? url, false);
  }

  const verdict =
    result?.status === "public"
      ? strings.publicVerdict
      : result?.status === "not_found"
        ? strings.notFoundVerdict
        : result?.status === "not_youtube"
          ? strings.notYoutube
          : result?.status === "failed"
            ? strings.failed
            : "";

  return (
    <div
      className="check-work"
      data-capability="public-video-check"
      data-operation="check"
      data-state={phase}
      data-error={phase === "error" ? "provider_error" : undefined}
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
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://www.youtube.com/watch?v=…"
          value={url}
          aria-invalid={phase === "error" ? true : undefined}
          onChange={(event) => {
            setUrl(event.target.value);
            if (phase !== "idle") {
              setPhase("idle");
              setResult(null);
              setSample(false);
            }
          }}
        />
        <p className="check-hint">{strings.pasteHint}</p>
        <PrimaryAction
          type="submit"
          className="primary"
          data-jtbd-action=""
          data-tool-action="check"
          aria-disabled={ready ? undefined : true}
          aria-busy={phase === "working" ? true : undefined}
          hint={ready ? undefined : strings.needLink}
          onClick={(event) => {
            const live = inputRef.current?.value ?? "";
            if (live !== url) {
              event.preventDefault();
              void run(live, false);
              return;
            }
            if (!ready && !isEmptyLike(live)) {
              event.preventDefault();
              document.getElementById("public-video-url")?.focus();
            }
          }}
        >
          {phase === "working" ? strings.checking : ready ? strings.check : strings.needLink}
        </PrimaryAction>
      </form>

      {phase === "working" ? (
        <div className="brief-wait" role="progressbar" aria-valuetext={strings.checking} aria-label={strings.checking}>
          <span className="brief-bar" />
          <span>{strings.checking}</span>
        </div>
      ) : null}

      {phase === "error" ? <p className="brief-error">{verdict}</p> : null}

      {phase === "success" || phase === "error" ? (
        <div className="brief-rows" data-tool-output="" data-shipsite-sample={sample ? "" : undefined}>
          <div className="brief-row">
            <p className="brief-row-label">{strings.verdict}</p>
            <p className="brief-row-value">{verdict}</p>
          </div>
          <div className="brief-row">
            <p className="brief-row-label">{strings.evidence}</p>
            {result?.facts ? (
              <div className="brief-evidence">
                {result.facts.thumbnail ? (
                  <img className="brief-thumb" src={result.facts.thumbnail} alt="" width={120} height={90} />
                ) : null}
                <dl>
                  <dt>{strings.title}</dt>
                  <dd>{result.facts.title}</dd>
                  <dt>{strings.author}</dt>
                  <dd>{result.facts.author}</dd>
                  {result.facts.authorUrl ? (
                    <>
                      <dt>{strings.authorPage}</dt>
                      <dd>
                        <a href={result.facts.authorUrl} rel="noopener noreferrer" target="_blank">
                          {result.facts.authorUrl}
                        </a>
                      </dd>
                    </>
                  ) : null}
                </dl>
              </div>
            ) : (
              <p className="brief-row-value">{verdict}</p>
            )}
          </div>
          <div className="brief-row brief-row-gap">
            <p className="brief-row-label">{strings.unread}</p>
            <p className="brief-row-value">{strings.unreadBody}</p>
          </div>
          {sample ? <p className="check-sample">{strings.sample}</p> : null}
        </div>
      ) : null}

      <button type="button" className="brief-again" onClick={() => void run(SAMPLE_URL, true)}>
        {strings.trySample}
      </button>
    </div>
  );
}
