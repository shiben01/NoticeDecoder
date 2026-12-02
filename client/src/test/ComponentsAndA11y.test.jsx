import React, { useState } from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import { TRANSLATIONS } from "../translations";
import InputCard from "../components/InputCard";
import AudioPlayer from "../components/AudioPlayer";
import ResultView from "../components/ResultView";
import Checklist from "../components/Checklist";
import ClauseCompare from "../components/ClauseCompare";
import VerificationModal from "../components/VerificationModal";
import Header from "../components/Header";
import { MultilingualTTSPlayer } from "../utils/tts";
import { VERDICT_SAMPLES } from "./fixtures/verdictSamples.js";

beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  vi.restoreAllMocks();
});

it("enforces exact translation key parity across English, Bengali, and Hindi", () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  expect(Object.keys(TRANSLATIONS.bn).sort()).toEqual(enKeys);
  expect(Object.keys(TRANSLATIONS.hi).sort()).toEqual(enKeys);

  for (const key of enKeys) {
    expect(TRANSLATIONS.en[key].length).toBeGreaterThan(0);
    expect(TRANSLATIONS.bn[key].length).toBeGreaterThan(0);
    expect(TRANSLATIONS.hi[key].length).toBeGreaterThan(0);
  }
});

it("AudioPlayer starts silent, toggles play/pause, cycles speed, and stops on lang switch", () => {
  const playSpy = vi
    .spyOn(MultilingualTTSPlayer.prototype, "play")
    .mockImplementation((opts) => opts.onStart?.());
  const stopSpy = vi.spyOn(MultilingualTTSPlayer.prototype, "stop").mockImplementation(() => {});
  const speedSpy = vi
    .spyOn(MultilingualTTSPlayer.prototype, "setSpeed")
    .mockImplementation(() => {});

  const { rerender } = render(<AudioPlayer text="Test summary" lang="en" />);
  expect(playSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: /Listen to notice summary/i }));
  expect(playSpy).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: /Pause audio/i }));
  expect(stopSpy).toHaveBeenCalled();

  const speedBtn = screen.getByRole("button", { name: /Playback speed/i });
  expect(speedBtn).toHaveTextContent("1x");
  fireEvent.click(speedBtn);
  expect(speedBtn).toHaveTextContent("1.3x");
  expect(speedSpy).toHaveBeenCalledWith(1.25);
  fireEvent.click(speedBtn);
  expect(speedBtn).toHaveTextContent("1.5x");
  fireEvent.click(speedBtn);
  expect(speedBtn).toHaveTextContent("1x");

  fireEvent.click(
    screen.getByRole("button", {
      name: /Listen again|Listen to notice summary/i,
    })
  );
  rerender(<AudioPlayer text="বাংলা সারাংশ" lang="bn" />);
  expect(stopSpy).toHaveBeenCalled();
  expect(playSpy).toHaveBeenCalledTimes(2);
});

it("ResultView renders scam, genuine, and action verdicts with ClauseCompare and calendar CTA", () => {
  const { rerender } = render(
    <ResultView data={VERDICT_SAMPLES.scam} lang="en" onOpenVerification={() => {}} />
  );
  expect(screen.getByRole("alert")).toHaveTextContent(/DO NOT PAY ANY MONEY/i);
  expect(screen.getByText(/Cybercrime \/ Digital Arrest Scam/i)).toBeInTheDocument();

  const compareBtn = screen.getByRole("button", {
    name: /Compare Original Legal Clause/i,
  });
  expect(screen.queryByText(/officer@okaxis/i)).not.toBeInTheDocument();
  fireEvent.click(compareBtn);
  expect(screen.getByText(/officer@okaxis/i)).toBeInTheDocument();

  rerender(<ResultView data={VERDICT_SAMPLES.genuine} lang="en" onOpenVerification={() => {}} />);
  expect(screen.getByText(/No Action Required — Keep for Records/i)).toBeInTheDocument();

  rerender(<ResultView data={VERDICT_SAMPLES.action} lang="en" onOpenVerification={() => {}} />);
  expect(screen.getByText(/Section 143\(1\) Tax Mismatch Notice/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Set Calendar Alert/i })).toBeInTheDocument();
});

it("Checklist renders overdue countdowns and ClauseCompare returns null when empty", () => {
  const { container } = render(<ClauseCompare lang="en" />);
  expect(container.firstChild).toBeNull();

  render(
    <Checklist
      steps={[{ title: "Pay dues", detail: "Clear arrears" }]}
      deadline="2020-01-01"
      urgency="Urgent Action Required"
      lang="en"
      noticeTitle="Overdue Notice"
      onOpenVerification={() => {}}
    />
  );
  expect(screen.getByText(/Expired/i)).toBeInTheDocument();
  expect(screen.getByText(/0 of 1 Completed/i)).toBeInTheDocument();
});

it("VerificationModal traps Tab/Shift+Tab focus and closes on Escape", () => {
  function ModalHarness() {
    const [open, setOpen] = useState(false);
    return (
      <div>
        <button type="button" onClick={() => setOpen(true)}>
          Open Trigger
        </button>
        <VerificationModal isOpen={open} onClose={() => setOpen(false)} />
      </div>
    );
  }
  render(<ModalHarness />);
  const trigger = screen.getByRole("button", { name: "Open Trigger" });
  trigger.focus();
  fireEvent.click(trigger);

  const closeTop = screen.getByRole("button", {
    name: /Close authenticity modal/i,
  });
  const closeBottom = screen.getByRole("button", { name: /Got It, Thanks/i });
  expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  expect(document.activeElement).toBe(closeTop);

  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(closeBottom);
  fireEvent.keyDown(document, { key: "Tab", shiftKey: false });
  expect(document.activeElement).toBe(closeTop);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(document.activeElement).toBe(trigger);
});

it("Header triggers language switching, font toggle, and Listen callback", () => {
  const setLang = vi.fn();
  const setLargeFont = vi.fn();
  const onListenPage = vi.fn();
  render(
    <Header
      lang="en"
      setLang={setLang}
      largeFont={false}
      setLargeFont={setLargeFont}
      onListenPage={onListenPage}
    />
  );
  fireEvent.click(screen.getByText("English"));
  expect(setLang).toHaveBeenCalledWith("en");
  fireEvent.click(screen.getByRole("button", { name: /Listen to Page Audio Summary/i }));
  expect(onListenPage).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByLabelText("Standard font size"));
  expect(setLargeFont).toHaveBeenCalledWith(false);
});

it("passes vitest-axe accessibility audit on InputCard and every ResultView verdict", async () => {
  const { container: inputContainer } = render(
    <InputCard
      lang="en"
      targetLang="auto"
      setTargetLang={() => {}}
      onDecode={() => {}}
      onSelectSample={() => {}}
    />
  );
  expect(await axe(inputContainer)).toHaveNoViolations();

  for (const verdictKey of ["scam", "genuine", "action"]) {
    const { container } = render(
      <ResultView data={VERDICT_SAMPLES[verdictKey]} lang="en" onOpenVerification={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  }
});
