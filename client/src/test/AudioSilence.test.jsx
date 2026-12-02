import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import App from "../App";
import ResultView from "../components/ResultView";
import AudioPlayer from "../components/AudioPlayer";
import Header from "../components/Header";
import { MultilingualTTSPlayer } from "../utils/tts";

let playSpy;
let stopSpy;
let speakSpy;
let mediaPlaySpy;

beforeEach(() => {
  vi.restoreAllMocks();
  playSpy = vi
    .spyOn(MultilingualTTSPlayer.prototype, "play")
    .mockImplementation((options) => options?.onStart?.());
  stopSpy = vi.spyOn(MultilingualTTSPlayer.prototype, "stop").mockImplementation(() => {});
  speakSpy = vi.spyOn(window.speechSynthesis, "speak").mockImplementation(() => {});
  vi.spyOn(window.speechSynthesis, "cancel").mockImplementation(() => {});
  mediaPlaySpy = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockImplementation(() => Promise.resolve());
});

afterEach(() => {
  vi.restoreAllMocks();
});

function mockFetchHandlers(decodePayload, samplesPayload = []) {
  global.fetch = vi.fn().mockImplementation((url) => {
    if (url.includes("/api/samples")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ samples: samplesPayload }),
      });
    }
    if (url.includes("/api/decode")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(decodePayload),
      });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
}

it("decode success does not call any play or speak function", async () => {
  mockFetchHandlers({
    verdict: "action",
    urgency: "Urgent Action Required",
    issuer: "Income Tax Department",
    noticeTitle: "Section 143(1) Notice",
    simpleSummary: "Tax assessment notice.",
    spokenSummary: "This is a tax notice.",
    qa: [],
    steps: [],
    requiredDocuments: [],
  });

  render(<App />);
  fireEvent.click(screen.getByText(/Paste Notice Text/i));
  fireEvent.change(screen.getByPlaceholderText(/Paste full notice text/i), {
    target: { value: "Income tax notice content" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));

  await waitFor(() => expect(screen.getByText("Section 143(1) Notice")).toBeInTheDocument());
  expect(playSpy).not.toHaveBeenCalled();
  expect(speakSpy).not.toHaveBeenCalled();
  expect(mediaPlaySpy).not.toHaveBeenCalled();
});

it("switching language en -> bn -> hi keeps audio silent and updates text", () => {
  const base = {
    verdict: "action",
    urgency: "Action Recommended",
    qa: [],
    steps: [],
    requiredDocuments: [],
  };
  const en = {
    ...base,
    issuer: "Apollo",
    noticeTitle: "Hospital Discharge Notice",
    simpleSummary: "Genuine discharge notice.",
  };
  const bn = {
    ...base,
    issuer: "অ্যাপোলো",
    noticeTitle: "হাসপাতাল ডিসচার্জ নোটিশ",
    simpleSummary: "আসল হাসপাতাল ডিসচার্জ নোটিশ।",
  };
  const hi = {
    ...base,
    issuer: "अपोलो",
    noticeTitle: "अस्पताल डिस्चार्ज नोटिस",
    simpleSummary: "प्रामाणिक अस्पताल डिस्चार्ज नोटिस।",
  };

  const { rerender } = render(<ResultView data={en} lang="en" />);
  expect(screen.getByText("Genuine discharge notice.")).toBeInTheDocument();
  expect(playSpy).not.toHaveBeenCalled();

  rerender(<ResultView data={bn} lang="bn" />);
  expect(screen.getByText("আসল হাসপাতাল ডিসচার্জ নোটিশ।")).toBeInTheDocument();
  expect(playSpy).not.toHaveBeenCalled();

  rerender(<ResultView data={hi} lang="hi" />);
  expect(screen.getByText("प्रामाणिक अस्पताल डिस्चार्ज नोटिस।")).toBeInTheDocument();
  expect(playSpy).not.toHaveBeenCalled();
  expect(speakSpy).not.toHaveBeenCalled();
});

it("selecting a sample notice does not play audio", async () => {
  mockFetchHandlers({}, [
    {
      id: "tax",
      sampleText: "Sample tax text",
      data: {
        verdict: "action",
        urgency: "Urgent Action Required",
        issuer: "Income Tax Department",
        noticeTitle: "Tax Demand Notice",
        simpleSummary: "Tax assessment notice sample.",
        spokenSummary: "Sample tax readout.",
        qa: [],
        steps: [],
      },
    },
  ]);

  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: /Tax Notice/i }));
  await waitFor(() => expect(screen.getByText("Tax Demand Notice")).toBeInTheDocument());
  expect(playSpy).not.toHaveBeenCalled();
  expect(speakSpy).not.toHaveBeenCalled();
  expect(mediaPlaySpy).not.toHaveBeenCalled();
});

it("clicking play uses currently selected language and text", () => {
  const bengaliText = "এটি আয়কর দপ্তরের একটি নোটিশ।";
  render(<AudioPlayer text={bengaliText} lang="bn" />);
  expect(playSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: /Play audio readout|নোটিশের অডিও শুনুন/i }));
  expect(playSpy).toHaveBeenCalledTimes(1);
  expect(playSpy).toHaveBeenCalledWith(
    expect.objectContaining({ text: bengaliText, lang: "bn", speed: 1.0 })
  );
});

it("switching language during playback stops audio and resets button to play state", () => {
  const { rerender } = render(<AudioPlayer text="English summary" lang="en" />);
  fireEvent.click(
    screen.getByRole("button", {
      name: /Listen to notice summary|Play audio readout/i,
    })
  );
  expect(screen.getByText("pause")).toBeInTheDocument();

  rerender(<AudioPlayer text="বাংলা নোটিশ সারসংক্ষেপ" lang="bn" />);
  expect(stopSpy).toHaveBeenCalled();
  expect(screen.getByText("play_arrow")).toBeInTheDocument();
  expect(screen.queryByText("pause")).not.toBeInTheDocument();
});

it("header Listen button plays only when clicked", () => {
  const onListenMock = vi.fn();
  render(
    <Header
      lang="en"
      setLang={() => {}}
      largeFont={false}
      setLargeFont={() => {}}
      onListenPage={onListenMock}
    />
  );
  expect(onListenMock).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /Listen to Page Audio Summary/i }));
  expect(onListenMock).toHaveBeenCalledTimes(1);
});
