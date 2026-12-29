"use client";

import { useState } from "react";
import { PrimaryAction, ToolFrame } from "@/components/Layout";
import { track } from "@/lib/shipsite-events";
import { checkPublicVideo, type CheckResult } from "@/lib/public-check";
import type { UiStrings } from "@/lib/ui-strings";

const SAMPLE = "https://www.youtube.com/watch?v=dQw4w9wgxcq";

type Phase = "empty" | "ready" | "working" | "result" | "error";

export function PublicCheckTool({ strings }: { strings: UiStrings }) {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("empty");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [sample, setSample] = useState(false);
  const [message, setMessage] = useState("");

  const ready = url.trim().length > 0 && phase !== "working";

  function onUrl(value: string) {
    setUrl(value);
    setSample(false);
    setResult(null);
    setMessage("");
    setPhase(value.trim() ? "ready" : "empty");
  }

  function useSample() {
    setUrl(SAMPLE);
    setSample(true);
    setResult(null);
    setMessage("");
    setPhase("ready");
  }

  async function run() {
    if (!url.trim()) {
      setResult(null);
      setMessage(strings.needLink);
      setPhase("error");
      document.getElementById("video-url")?.focus();
      return;
    }
    setPhase("working");
    setResult(null);
    setMessage("");
    track("task_start", { capability: "public-video-check" });
    try {
      const next = await checkPublicVideo(url);
      if (next.status === "failed") {
        setResult(null);
        setPhase("error");
        setMessage(strings.failed);
        track("task_error", { capability: "public-video-check", reason: "embed_failed" });
        return;
      }
      if (next.status === "not_youtube") {
        setResult(null);
        setPhase("error");
        setMessage(strings.notYoutube);
        track("task_error", { capability: "public-video-check", reason: "not_youtube" });
        return;
      }
      setResult(next);
      setPhase("result");
      track("task_complete", { capability: "public-video-check", status: next.status });
    } catch {
      setResult(null);
      setPhase("error");
      setMessage(strings.failed);
      track("task_error", { capability: "public-video-check", reason: "embed_failed" });
    }
  }

  const frameState = phase === "result" ? "success" : phase === "error" ? "error" : phase === "working" ? "working" : "idle";

  return (
    <div
      className="check"
      data-capability="public-video-check"
      data-operation="check"
      data-state={frameState}
      data-error={phase === "error" ? "check_failed" : undefined}
      data-shipsite-manual-tasks=""
    >
      <ToolFrame
        label={strings.check}
        state={frameState}
        error={phase === "error" ? "check_failed" : undefined}
        input={
          <div className="check-field">
            <label className="check-label" htmlFor="video-url">{strings.pasteLabel}</label>
            <input
              id="video-url"
              className="check-input"
              data-tool-input="url"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://www.youtube.com/watch?v="
              value={url}
              onChange={(event) => onUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void run();
                }
              }}
            />
            <p className="check-hint">{strings.pasteHint}</p>
          </div>
        }
      >
        <PrimaryAction
          data-tool-action="check"
          aria-disabled={ready ? undefined : true}
          aria-busy={phase === "working" ? true : undefined}
          onClick={() => void run()}
        >
          {phase === "working" ? strings.checking : ready ? strings.check : strings.needLink}
        </PrimaryAction>
        <button type="button" className="check-sample" data-shipsite-sample="" onClick={useSample}>
          {strings.trySample}
        </button>

        {phase === "working" ? (
          <div className="check-wait" role="progressbar" aria-valuemin={0} aria-valuemax={1} aria-valuetext={strings.checking}>
            <span className="check-bar" />
            <p>{strings.checking}</p>
          </div>
        ) : null}

        {phase === "error" ? (
          <p className="check-error" role="alert" data-tool-output="">
            {message || strings.needLink}
          </p>
        ) : null}

        {result ? (
          <div className="brief" data-tool-output="" data-shipsite-sample={sample ? "" : undefined}>
            <div className="brief-row">
              <p className="brief-name">{strings.verdict}</p>
              <p>{result.status === "public" ? strings.publicVerdict : strings.notFoundVerdict}</p>
            </div>
            <div className={`brief-row${result.facts ? "" : " brief-gap"}`}>
              <p className="brief-name">{strings.evidence}</p>
              {result.facts ? (
                <dl>
                  <div><dt>{strings.title}</dt><dd>{result.facts.title}</dd></div>
                  <div><dt>{strings.author}</dt><dd>{result.facts.author}</dd></div>
                  <div>
                    <dt>{strings.authorPage}</dt>
                    <dd>{result.facts.authorUrl ? <a href={result.facts.authorUrl}>{result.facts.authorUrl}</a> : "—"}</dd>
                  </div>
                  <div>
                    <dt>{strings.thumbnail}</dt>
                    <dd>{result.facts.thumbnail ? <img src={result.facts.thumbnail} alt="" width={120} height={90} /> : "—"}</dd>
                  </div>
                </dl>
              ) : (
                <p className="brief-hatch">{strings.notFoundVerdict}</p>
              )}
            </div>
            <div className="brief-row brief-gap">
              <p className="brief-name">{strings.unread}</p>
              <p className="brief-hatch">{strings.unreadBody}</p>
            </div>
            <button type="button" className="check-again" onClick={() => onUrl("")}>{strings.again}</button>
          </div>
        ) : null}
      </ToolFrame>
    </div>
  );
}
