"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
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
  const ready = !isEmptyLike(url);

  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    const sync = () => {
      const next = field.value;
      setUrl((current) => (current === next ? current : next));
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

  function liveValue() {
    return inputRef.current?.value ?? url;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const live = liveValue();
    if (isEmptyLike(live)) {
      setUrl(live);
      inputRef.current?.focus();
      return;
    }
    void run(live, false);
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    const live = liveValue();
    if (live !== url) setUrl(live);
    if (!isEmptyLike(live)) return;
    event.preventDefault();
    inputRef.current?.focus();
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
          defaultValue=""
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
        <p className="check-sample-offer">
          <button
            type="button"
            className="brief-again"
            data-demo-sample
            data-shipsite-example=""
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
        <PrimaryAction
          type="submit"
          className="primary"
          data-jtbd-action=""
          data-tool-action="check"
          data-ready={ready ? "true" : "false"}
          aria-disabled={ready ? undefined : true}
          aria-busy={phase === "working" ? true : undefined}
          onPointerDown={onPointerDown}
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
          <p className="brief-verdict">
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
