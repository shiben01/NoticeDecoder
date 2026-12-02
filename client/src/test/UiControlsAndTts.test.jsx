import React from "react";
import { it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Header from "../components/Header";
import ResultView from "../components/ResultView";
import InputCard from "../components/InputCard";
import { CartoonButton } from "@/components/ui/cartoon-button";
import { splitSentences, findBestVoice } from "../utils/tts";
import { checkDocumentStability } from "../utils/documentDetector";

it("Header calls setLang and setLargeFont when language or font size toggles are clicked", () => {
  const setLang = vi.fn();
  const setLargeFont = vi.fn();
  render(
    <Header
      lang="en"
      setLang={setLang}
      largeFont={false}
      setLargeFont={setLargeFont}
      onListenPage={() => {}}
    />
  );

  fireEvent.click(screen.getByText("বাংলা"));
  expect(setLang).toHaveBeenCalledWith("bn");
  fireEvent.click(screen.getByText("हिन्दी"));
  expect(setLang).toHaveBeenCalledWith("hi");
  fireEvent.click(screen.getByLabelText("Enlarge font size"));
  expect(setLargeFont).toHaveBeenCalledWith(true);
});

it("splits Bengali sentences on dari and matches BCP-47 voice candidates", () => {
  const bnText = "এটি আপনার ইনকাম ট্যাক্স নোটিশ। ১৫ দিনের মধ্যে উত্তর দিন! কোনো টাকা পাঠাবেন না।";
  expect(splitSentences(bnText)).toEqual([
    "এটি আপনার ইনকাম ট্যাক্স নোটিশ।",
    "১৫ দিনের মধ্যে উত্তর দিন!",
    "কোনো টাকা পাঠাবেন না।",
  ]);
  const voices = [
    { name: "David", lang: "en-US" },
    { name: "Bangla", lang: "bn-IN" },
    { name: "Hindi", lang: "hi-IN" },
  ];
  expect(findBestVoice(voices, "bn").lang).toBe("bn-IN");
  expect(findBestVoice(voices, "hi").lang).toBe("hi-IN");
  expect(findBestVoice(voices, "en").lang).toBe("en-US");
});

it("InputCard switches to Camera tab and validates document boundary stability", async () => {
  render(
    <InputCard
      lang="en"
      targetLang="auto"
      setTargetLang={() => {}}
      noticeText=""
      setNoticeText={() => {}}
      selectedFile={null}
      setSelectedFile={() => {}}
      onDecode={() => {}}
      loading={false}
      onSelectSample={() => {}}
      activeSampleId="tax"
      error={null}
      setError={() => {}}
    />
  );
  fireEvent.click(screen.getByRole("tab", { name: /scan camera/i }));
  expect(await screen.findByText(/Point your webcam or phone camera/i)).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: /Open Lens Viewfinder/i })).toBeInTheDocument();

  const stable = checkDocumentStability(
    [
      { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
      { detected: true, bounds: { x: 11, y: 15, width: 80, height: 71 } },
      { detected: true, bounds: { x: 10, y: 16, width: 79, height: 70 } },
      { detected: true, bounds: { x: 11, y: 15, width: 80, height: 70 } },
    ],
    5
  );
  expect(stable.isSteady).toBe(true);
  expect(stable.averageBounds.x).toBe(11);

  const erratic = checkDocumentStability(
    [
      { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
      { detected: false, bounds: null },
      { detected: true, bounds: { x: 30, y: 40, width: 50, height: 50 } },
      { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
    ],
    5
  );
  expect(erratic.isSteady).toBe(false);
});

it("CartoonButton handles enabled, disabled, and loading states cleanly", () => {
  const onClick = vi.fn();
  const { rerender } = render(<CartoonButton label="Decode This Now" onClick={onClick} />);
  fireEvent.click(screen.getByRole("button", { name: /Decode This Now/i }));
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(<CartoonButton label="Decode This Now" disabled={true} onClick={onClick} />);
  expect(screen.getByRole("button", { name: /Decode This Now/i })).toBeDisabled();

  rerender(<CartoonButton label="Decoding..." loading={true} onClick={onClick} />);
  const busyBtn = screen.getByRole("button", { name: /Decoding.../i });
  expect(busyBtn).toBeDisabled();
  expect(busyBtn).toHaveAttribute("aria-busy", "true");
});

it("InputCard enables Decode button only with input", () => {
  const onDecode = vi.fn();
  const baseProps = {
    lang: "en",
    targetLang: "auto",
    setTargetLang: () => {},
    selectedFile: null,
    setSelectedFile: () => {},
    onDecode,
    loading: false,
    onSelectSample: () => {},
    activeSampleId: "tax",
    error: null,
    setError: () => {},
  };
  const { rerender } = render(<InputCard {...baseProps} noticeText="" setNoticeText={() => {}} />);
  expect(screen.getByRole("button", { name: /Decode This Now/i })).toBeDisabled();

  rerender(<InputCard {...baseProps} noticeText="Tax Demand Notice" setNoticeText={() => {}} />);
  const decodeBtn = screen.getByRole("button", { name: /Decode This Now/i });
  expect(decodeBtn).toBeEnabled();
  fireEvent.click(decodeBtn);
  expect(onDecode).toHaveBeenCalled();
});

it("ResultView renders Bengali translations", () => {
  const res = render(
    <ResultView
      data={{
        verdict: "action",
        urgency: "Urgent Action Required",
        issuer: "আয়কর দপ্তর",
        noticeTitle: "নোটিশ",
        simpleSummary: "আয়কর দপ্তর আপনার রিটার্ন পরীক্ষা করেছে।",
        qa: [],
        steps: [],
      }}
      lang="bn"
    />
  );
  expect(res.getByText("আয়কর দপ্তর আপনার রিটার্ন পরীক্ষা করেছে।")).toBeInTheDocument();
  expect(res.getByText("আয়কর দপ্তর")).toBeInTheDocument();
});
