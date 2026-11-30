import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import App from "../App";
import ResultView from "../components/ResultView";
import AudioPlayer from "../components/AudioPlayer";
import Header from "../components/Header";
import { MultilingualTTSPlayer } from "../utils/tts";

describe("Audio Silence & User-Click-Only Guarantees", () => {
  let playSpy;
  let stopSpy;
  let speakSpy;
  let cancelSpy;
  let mediaPlaySpy;

  beforeEach(() => {
    vi.restoreAllMocks();

    playSpy = vi
      .spyOn(MultilingualTTSPlayer.prototype, "play")
      .mockImplementation(function (options) {
        if (options && options.onStart) {
          options.onStart();
        }
      });

    stopSpy = vi
      .spyOn(MultilingualTTSPlayer.prototype, "stop")
      .mockImplementation(() => {});

    speakSpy = vi
      .spyOn(window.speechSynthesis, "speak")
      .mockImplementation(() => {});

    cancelSpy = vi
      .spyOn(window.speechSynthesis, "cancel")
      .mockImplementation(() => {});

    mediaPlaySpy = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockImplementation(() => Promise.resolve());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("decode success does not call any play or speak function", async () => {
    const mockNotice = {
      verdict: "action",
      urgency: "Urgent Action Required",
      issuer: "Income Tax Department",
      noticeTitle: "Section 143(1) Notice",
      simpleSummary: "Tax assessment notice.",
      spokenSummary: "This is a tax notice. Please check your portal.",
      qa: [],
      steps: [],
      requiredDocuments: [],
    };

    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.includes("/api/samples")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ samples: [] }),
        });
      }
      if (url.includes("/api/decode")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockNotice),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    render(<App />);

    // Switch to Paste tab and enter text
    const pasteTab = screen.getByText(/Paste Notice Text/i);
    fireEvent.click(pasteTab);

    const textarea = screen.getByPlaceholderText(/Paste full notice text/i);
    fireEvent.change(textarea, { target: { value: "Income tax notice content" } });

    // Click Decode
    const decodeBtn = screen.getByRole("button", { name: /Decode This Now/i });
    fireEvent.click(decodeBtn);

    // Wait for decoded output to appear on screen
    await waitFor(() => {
      expect(screen.getByText("Section 143(1) Notice")).toBeInTheDocument();
    });

    // Zero audio calls!
    expect(playSpy).not.toHaveBeenCalled();
    expect(speakSpy).not.toHaveBeenCalled();
    expect(mediaPlaySpy).not.toHaveBeenCalled();
  });

  it("switching language English -> Bengali -> Hindi with a result on screen does not call any play or speak function, and the text changes", async () => {
    const mockEnglishNotice = {
      verdict: "action",
      urgency: "Action Recommended",
      issuer: "Apollo Multispeciality Hospitals Ltd.",
      noticeTitle: "Hospital Discharge Notice",
      simpleSummary: "This is a genuine discharge and bill clearance notice.",
      spokenSummary: "This is a hospital notice.",
      qa: [],
      steps: [],
      requiredDocuments: [],
    };

    const mockBengaliNotice = {
      ...mockEnglishNotice,
      issuer: "অ্যাপোলো মাল্টিস্পেশালিটি হসপিটালস",
      noticeTitle: "হাসপাতাল ডিসচার্জ নোটিশ",
      simpleSummary: "এটি একটি আসল হাসপাতাল ডিসচার্জ ও বিল ক্লিয়ারেন্স নোটিশ।",
      spokenSummary: "এটি একটি হাসপাতালের নোটিশ।",
    };

    const mockHindiNotice = {
      ...mockEnglishNotice,
      issuer: "अपोलो मल्टीस्पेशलिटी हॉस्पिटल्स",
      noticeTitle: "अस्पताल डिस्चार्ज नोटिस",
      simpleSummary: "यह एक प्रामाणिक अस्पताल डिस्चार्ज और बिल क्लीयरेंस नोटिस है।",
      spokenSummary: "यह एक अस्पताल का नोटिस है।",
    };

    const { rerender } = render(
      <ResultView data={mockEnglishNotice} lang="en" />
    );

    expect(
      screen.getByText("This is a genuine discharge and bill clearance notice.")
    ).toBeInTheDocument();
    expect(playSpy).not.toHaveBeenCalled();
    expect(speakSpy).not.toHaveBeenCalled();

    // Switch to Bengali
    rerender(<ResultView data={mockBengaliNotice} lang="bn" />);

    expect(
      screen.getByText("এটি একটি আসল হাসপাতাল ডিসচার্জ ও বিল ক্লিয়ারেন্স নোটিশ।")
    ).toBeInTheDocument();
    expect(playSpy).not.toHaveBeenCalled();
    expect(speakSpy).not.toHaveBeenCalled();

    // Switch to Hindi
    rerender(<ResultView data={mockHindiNotice} lang="hi" />);

    expect(
      screen.getByText("यह एक प्रामाणिक अस्पताल डिस्चार्ज और बिल क्लीयरेंस नोटिस है।")
    ).toBeInTheDocument();
    expect(playSpy).not.toHaveBeenCalled();
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it("selecting a sample notice does not play audio", async () => {
    const mockSamples = [
      {
        id: "tax",
        sampleText: "Sample tax text",
        data: {
          verdict: "action",
          urgency: "Urgent Action Required",
          issuer: "Income Tax Department",
          noticeTitle: "Tax Demand Notice",
          simpleSummary: "Tax assessment notice sample.",
          spokenSummary: "Sample tax notice readout.",
          qa: [],
          steps: [],
        },
      },
    ];

    global.fetch = vi.fn().mockImplementation((url) => {
      if (url.includes("/api/samples")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ samples: mockSamples }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });

    render(<App />);

    // Click sample chip
    const taxChip = await screen.findByRole("button", {
      name: /Tax Notice/i,
    });
    fireEvent.click(taxChip);

    // Wait for sample result to render
    await waitFor(() => {
      expect(screen.getByText("Tax Demand Notice")).toBeInTheDocument();
    });

    // Zero audio calls!
    expect(playSpy).not.toHaveBeenCalled();
    expect(speakSpy).not.toHaveBeenCalled();
    expect(mediaPlaySpy).not.toHaveBeenCalled();
  });

  it("clicking the play button calls play once, with the currently selected language and text", () => {
    const bengaliText = "এটি আয়কর দপ্তরের একটি নোটিশ।";
    render(<AudioPlayer text={bengaliText} lang="bn" />);

    // Initially silent
    expect(playSpy).not.toHaveBeenCalled();

    const playBtn = screen.getByRole("button", {
      name: /Play audio readout|নোটিশের অডিও শুনুন/i,
    });

    fireEvent.click(playBtn);

    // Called once with Bengali text and bn lang
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        text: bengaliText,
        lang: "bn",
        speed: 1.0,
      })
    );
  });

  it("switching the language while audio is playing stops the audio and the button returns to the play state", () => {
    const { rerender } = render(
      <AudioPlayer text="English spoken notice summary" lang="en" />
    );

    const playBtn = screen.getByRole("button", {
      name: /Listen to notice summary|Play audio readout/i,
    });

    // User starts playback
    fireEvent.click(playBtn);
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Button shows pause icon while playing
    expect(screen.getByText("pause")).toBeInTheDocument();

    // Language changes to Bengali while audio was playing
    rerender(<AudioPlayer text="বাংলা নোটিশ সারসংক্ষেপ" lang="bn" />);

    // Audio was stopped immediately
    expect(stopSpy).toHaveBeenCalled();

    // Button returned to idle play state
    expect(screen.getByText("play_arrow")).toBeInTheDocument();
    expect(screen.queryByText("pause")).not.toBeInTheDocument();
  });

  it("the header Listen button plays only when clicked", () => {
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

    // Not clicked: no audio
    expect(onListenMock).not.toHaveBeenCalled();

    const listenBtn = screen.getByRole("button", {
      name: /Listen to Page Audio Summary/i,
    });

    fireEvent.click(listenBtn);
    expect(onListenMock).toHaveBeenCalledTimes(1);
  });
});
