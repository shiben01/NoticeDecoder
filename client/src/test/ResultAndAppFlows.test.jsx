import React from "react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "../App";
import ResultView from "../components/ResultView";
import PastePanel from "../components/PastePanel";
import InputTabBar from "../components/InputTabBar";
import Header from "../components/Header";
import { TRANSLATIONS } from "../translations";
import { VERDICT_SAMPLES } from "./fixtures/verdictSamples.js";

const origFetch = global.fetch;
beforeEach(() => {
  vi.restoreAllMocks();
});
afterEach(() => {
  global.fetch = origFetch;
});

it("ResultView supports Print, Share via navigator.share, and Share clipboard toast fallback", async () => {
  const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
  const shareSpy = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", {
    value: shareSpy,
    configurable: true,
  });

  render(<ResultView data={VERDICT_SAMPLES.action} lang="en" onOpenVerification={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Print/i }));
  expect(printSpy).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole("button", { name: /Share/i }));
  expect(shareSpy).toHaveBeenCalledTimes(1);

  Object.defineProperty(navigator, "share", {
    value: undefined,
    configurable: true,
  });
  const writeSpy = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: writeSpy },
    configurable: true,
  });
  fireEvent.click(screen.getByRole("button", { name: /Share/i }));
  expect(writeSpy).toHaveBeenCalled();
  expect(await screen.findByText(TRANSLATIONS.en.copiedToast)).toBeInTheDocument();
});

it("PastePanel shows >20k warning, clears text, and InputTabBar switches target language", () => {
  const setText = vi.fn();
  const longStr = "x".repeat(20005);
  render(<PastePanel noticeText={longStr} setNoticeText={setText} t={TRANSLATIONS.en} />);
  expect(screen.getByText(/exceeds 20,000 limit/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Clear Text/i }));
  expect(setText).toHaveBeenCalledWith("");

  const setTargetLang = vi.fn();
  render(
    <InputTabBar
      activeTab="paste"
      onTabSwitch={vi.fn()}
      targetLang="auto"
      setTargetLang={setTargetLang}
      t={TRANSLATIONS.en}
    />
  );
  fireEvent.change(screen.getByLabelText(/Notice Language/i), {
    target: { value: "bn" },
  });
  expect(setTargetLang).toHaveBeenCalledWith("bn");
});

it("Header navigation scrolls cleanly and logo scrolls window to top", () => {
  window.scrollTo = vi.fn();
  const scrollIntoViewMock = vi.fn();
  const el = document.createElement("div");
  el.id = "decoder-section";
  el.scrollIntoView = scrollIntoViewMock;
  document.body.appendChild(el);

  render(
    <Header
      lang="en"
      setLang={vi.fn()}
      largeFont={false}
      setLargeFont={vi.fn()}
      onListenPage={vi.fn()}
    />
  );
  fireEvent.click(screen.getByText("Decoder"));
  expect(scrollIntoViewMock).toHaveBeenCalled();
  fireEvent.click(screen.getByText(TRANSLATIONS.en.brandName));
  expect(window.scrollTo).toHaveBeenCalled();
  el.remove();
});

it("App handles Ctrl+Enter shortcut, error dismissal, verification modal, and result translation", async () => {
  global.fetch = vi.fn().mockImplementation((url) => {
    if (url === "/api/decode") {
      return Promise.resolve({
        ok: true,
        headers: { get: () => "application/json" },
        json: async () => ({
          ...VERDICT_SAMPLES.action,
          _model: "gemini-mock",
        }),
      });
    }
    if (url === "/api/translate") {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          ...VERDICT_SAMPLES.action,
          noticeTitle: "অনুদিত নোটিশ",
        }),
      });
    }
    return Promise.resolve({ ok: true, json: async () => ({ samples: [] }) });
  });

  render(<App />);
  fireEvent.click(screen.getByRole("tab", { name: /paste/i }));
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
  expect(await screen.findByRole("alert")).toHaveTextContent(/enter notice text/i);
  fireEvent.click(screen.getByRole("button", { name: /Dismiss error/i }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/paste/i), {
    target: { value: "Tax notice body" },
  });
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
  expect(
    (await screen.findAllByText(/Section 143\(1\) Tax Mismatch Notice/i)).length
  ).toBeGreaterThanOrEqual(1);

  fireEvent.click(await screen.findByRole("button", { name: /Notice Verification & Scam Check/i }));
  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Got It, Thanks/i }));

  fireEvent.click(screen.getByRole("button", { name: "বাংলা" }));
  await waitFor(() => expect(screen.getByText("অনুদিত নোটিশ")).toBeInTheDocument());
});
