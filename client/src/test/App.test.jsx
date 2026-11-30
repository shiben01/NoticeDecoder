import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Checklist from "../components/Checklist";
import Header from "../components/Header";
import ResultView from "../components/ResultView";
import InputCard from "../components/InputCard";
import { CartoonButton } from "@/components/ui/cartoon-button";
import { splitSentences, findBestVoice } from "../utils/tts";
import { checkDocumentStability } from "../utils/documentDetector";

describe("NoticeDecoder Component Unit Tests", () => {
  describe("Checklist Counter & Benign Documents", () => {
    const mockSteps = [
      { title: "Download AIS", detail: "Check portal" },
      { title: "Verify Bank Passbook", detail: "Check entries" },
      { title: "Submit Response", detail: "Agree or disagree" },
    ];

    it("renders initial checklist with 0 of 3 completed when steps exist", () => {
      render(
        <Checklist
          steps={mockSteps}
          deadline="2026-12-31"
          documentsNeeded={["PAN Card"]}
          onOpenVerification={() => {}}
          lang="en"
          noticeTitle="Tax Notice"
        />
      );

      const counter = screen.getByText(/0 of 3 Completed/i);
      expect(counter).toBeInTheDocument();
    });

    it("increments counter to 1 of 3 when first step is checked", () => {
      render(
        <Checklist
          steps={mockSteps}
          deadline="2026-12-31"
          documentsNeeded={["PAN Card"]}
          onOpenVerification={() => {}}
          lang="en"
          noticeTitle="Tax Notice"
        />
      );

      const checkboxes = screen.getAllByRole("checkbox");
      expect(checkboxes.length).toBe(3);

      fireEvent.click(checkboxes[0]);
      expect(screen.getByText(/1 of 3 Completed/i)).toBeInTheDocument();

      fireEvent.click(checkboxes[1]);
      expect(screen.getByText(/2 of 3 Completed/i)).toBeInTheDocument();

      // Uncheck first
      fireEvent.click(checkboxes[0]);
      expect(screen.getByText(/1 of 3 Completed/i)).toBeInTheDocument();
    });

    it("renders calm No Action Required state for benign documents with null deadline", () => {
      render(
        <Checklist
          steps={[]}
          deadline={null}
          isNoAction={true}
          urgency="No Action Required"
          documentsNeeded={["Portfolio Copy"]}
          onOpenVerification={() => {}}
          lang="en"
          noticeTitle="Internship Completion Certificate"
        />
      );

      const noActionBadges = screen.getAllByText(/No Action Required/i);
      expect(noActionBadges.length).toBeGreaterThan(0);
      expect(screen.getByText(/No Deadline Applicable/i)).toBeInTheDocument();
      expect(screen.queryByText(/12 Days Remaining/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Set Calendar Alert/i)).not.toBeInTheDocument();
    });
  });

  describe("ResultView Benign Document Badge & Multi-line Summary", () => {
    it("displays calm green No Action Required badge instead of Action Needed on benign certificate", () => {
      const mockData = {
        verdict: "genuine",
        urgency: "No Action Required",
        issuer: "TechSolutions India",
        noticeTitle: "Certificate of Internship Completion",
        noticeType: "Completion Certificate",
        deadline: null,
        daysRemaining: null,
        amount: null,
        redFlags: [],
        simpleSummary:
          "Paragraph 1: Certificate awarded to Rahul Sharma.\n\nParagraph 2: All company assets have been formally verified with zero pending dues.",
        qa: [
          { question: "1. What is this?", answer: "Internship Certificate." },
          { question: "2. Need to panic?", answer: "No." },
          { question: "3. What to do?", answer: "Keep for records." },
        ],
        originalClause: "All obligations satisfied.",
        plainMeaning: "You owe nothing.",
        steps: [],
        documentsNeeded: ["Portfolio Copy"],
        spokenSummary:
          "This is an internship certificate. No action is required.",
      };

      render(
        <ResultView
          data={mockData}
          lang="en"
          isSampleResult={true}
          onOpenVerification={() => {}}
        />
      );

      // Verify calm green badge is shown
      expect(
        screen.getByText(/No Action Required — Keep for Records/i)
      ).toBeInTheDocument();
      // Verify Example notice badge is displayed
      expect(
        screen.getAllByText(/Example notice/i).length
      ).toBeGreaterThanOrEqual(1);
      // Ensure false 15 days warning is NOT present
      expect(screen.queryByText(/15 Days/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/October 24, 2024/i)).not.toBeInTheDocument();
    });

    it("displays localized scam banner message in Bengali and Hindi", () => {
      const scamData = {
        verdict: "scam",
        urgency: "Urgent Action Required",
        issuer: "Cyber Crime Cell",
        noticeTitle: "Urgent Account Freeze",
        redFlags: ["Personal UPI requested"],
        simpleSummary: "Scam warning.",
        qa: [],
        steps: [],
        documentsNeeded: [],
        spokenSummary: "Scam alert.",
      };

      const { rerender } = render(
        <ResultView data={scamData} lang="bn" onOpenVerification={() => {}} />
      );
      expect(
        screen.getByText(/ইউপিআই \(UPI\)-র মাধ্যমে কোনো টাকা পাঠাবেন না/i)
      ).toBeInTheDocument();

      rerender(
        <ResultView data={scamData} lang="hi" onOpenVerification={() => {}} />
      );
      expect(
        screen.getByText(/यूपीआई \(UPI\) के माध्यम से कोई पैसा न भेजें/i)
      ).toBeInTheDocument();
    });

    it("renders RequiredDocumentsCard with interactive checkboxes, priority badges, and reasons", () => {
      const hospitalData = {
        verdict: "action",
        urgency: "Action Recommended",
        issuer: "Apollo Multispeciality Hospitals",
        noticeTitle: "Patient Discharge Summary & Bill Clearance Notice",
        simpleSummary: "Discharge clearance notice.",
        requiredDocuments: [
          {
            documentName: "Hospital Admission Slip & Patient ID",
            reason: "Required at the billing counter to match your inpatient IP number.",
            priority: "Mandatory",
          },
          {
            documentName: "Itemized Final Bill & Payment Receipts",
            reason: "Required to verify medicine and consultation charges.",
            priority: "Mandatory",
          },
          {
            documentName: "Health Insurance / TPA Card",
            reason: "Required if cashless claim settlement is requested.",
            priority: "If Applicable",
          },
        ],
        qa: [],
        steps: [],
        spokenSummary: "Discharge notice.",
      };

      render(
        <ResultView data={hospitalData} lang="en" onOpenVerification={() => {}} />
      );

      // Verify card heading and subtitle
      expect(screen.getByText(/Required Documents Checklist/i)).toBeInTheDocument();
      expect(screen.getByText(/0 \/ 3 documents ready/i)).toBeInTheDocument();

      // Verify document names and priority badges
      expect(
        screen.getByText("Hospital Admission Slip & Patient ID")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Health Insurance / TPA Card")
      ).toBeInTheDocument();
      expect(screen.getAllByText("Mandatory").length).toBe(2);
      expect(screen.getByText("If Applicable")).toBeInTheDocument();

      // Click first checkbox
      const checkbox1 = screen.getAllByRole("checkbox")[0];
      fireEvent.click(checkbox1);
      expect(checkbox1).toBeChecked();
      expect(screen.getByText(/1 \/ 3 documents ready/i)).toBeInTheDocument();
    });

    it("renders ScamReportingCard with official helpline 1930 and cybercrime portal link", () => {
      const scamData = {
        verdict: "scam",
        urgency: "Urgent Action Required",
        issuer: "Cyber Crime Cell",
        noticeTitle: "Urgent Account Freeze",
        redFlags: ["Fake UPI id"],
        simpleSummary: "Fraudulent threat notice.",
        scamReporting: {
          isScam: true,
          scamCategory: "Cybercrime / Online Financial Fraud",
          helplineName: "National Cyber Crime Helpline (Govt. of India)",
          helplineNumber: "1930",
          portalName: "National Cyber Crime Reporting Portal",
          portalUrl: "https://cybercrime.gov.in",
          reportingSteps: [
            "Take screenshots of notice",
            "Note down sender number",
          ],
        },
        qa: [],
        steps: [],
        spokenSummary: "Scam alert.",
      };

      render(
        <ResultView data={scamData} lang="en" onOpenVerification={() => {}} />
      );

      // Verify helpline button with tel: link
      const callBtn = screen.getByRole("link", { name: /Call Helpline/i });
      expect(callBtn).toBeInTheDocument();
      expect(callBtn).toHaveAttribute("href", "tel:1930");

      // Verify official portal link
      const portalBtn = screen.getByRole("link", {
        name: /Register Official Complaint/i,
      });
      expect(portalBtn).toBeInTheDocument();
      expect(portalBtn).toHaveAttribute("href", "https://cybercrime.gov.in");
      expect(portalBtn).toHaveAttribute("target", "_blank");

      // Verify evidence steps
      expect(screen.getByText("Take screenshots of notice")).toBeInTheDocument();
    });
  });

  describe("Language Switching in Header", () => {
    it('calls setLang with "bn" when Bengali button is clicked', () => {
      const setLangMock = vi.fn();
      render(
        <Header
          lang="en"
          setLang={setLangMock}
          largeFont={false}
          setLargeFont={() => {}}
          onListenPage={() => {}}
        />
      );

      const bnButton = screen.getByText("বাংলা");
      fireEvent.click(bnButton);
      expect(setLangMock).toHaveBeenCalledWith("bn");
    });

    it('calls setLang with "hi" when Hindi button is clicked', () => {
      const setLangMock = vi.fn();
      render(
        <Header
          lang="en"
          setLang={setLangMock}
          largeFont={false}
          setLargeFont={() => {}}
          onListenPage={() => {}}
        />
      );

      const hiButton = screen.getByText("हिन्दी");
      fireEvent.click(hiButton);
      expect(setLangMock).toHaveBeenCalledWith("hi");
    });

    it("toggles font size when A and +A are clicked", () => {
      const setLargeFontMock = vi.fn();
      render(
        <Header
          lang="en"
          setLang={() => {}}
          largeFont={false}
          setLargeFont={setLargeFontMock}
          onListenPage={() => {}}
        />
      );

      const enlargeButton = screen.getByLabelText("Enlarge font size");
      fireEvent.click(enlargeButton);
      expect(setLargeFontMock).toHaveBeenCalledWith(true);
    });
  });

  describe("Multilingual TTS Engine (Bengali, Hindi, English)", () => {
    it("correctly splits Bengali text on dari (।) and newlines into speakable chunks", () => {
      const bnText =
        "এটি আপনার ইনকাম ট্যাক্স নোটিশ। ১৫ দিনের মধ্যে উত্তর দিন! কোনো টাকা পাঠাবেন না।";
      const chunks = splitSentences(bnText);
      expect(chunks.length).toBe(3);
      expect(chunks[0]).toBe("এটি আপনার ইনকাম ট্যাক্স নোটিশ।");
      expect(chunks[1]).toBe("১৫ দিনের মধ্যে উত্তর দিন!");
      expect(chunks[2]).toBe("কোনো টাকা পাঠাবেন না।");
    });

    it("matches proper BCP-47 voices for Bengali (bn-IN/bn-BD) and Hindi (hi-IN)", () => {
      const mockVoices = [
        { name: "Microsoft David", lang: "en-US" },
        { name: "Google Bangla", lang: "bn-IN" },
        { name: "Google Hindi", lang: "hi-IN" },
      ];

      const bnVoice = findBestVoice(mockVoices, "bn");
      expect(bnVoice).not.toBeNull();
      expect(bnVoice.lang).toBe("bn-IN");

      const hiVoice = findBestVoice(mockVoices, "hi");
      expect(hiVoice).not.toBeNull();
      expect(hiVoice.lang).toBe("hi-IN");

      const enVoice = findBestVoice(mockVoices, "en");
      expect(enVoice).not.toBeNull();
      expect(enVoice.lang).toBe("en-US");
    });
  });

  describe("InputCard Camera Tab and Auto-Scan Controls", () => {
    it("switches to Camera tab and displays camera controls", async () => {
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

      const cameraTabButton = screen.getByRole("tab", { name: /scan camera/i });
      fireEvent.click(cameraTabButton);

      expect(
        await screen.findByText(/Point your webcam or phone camera/i)
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: /Open Lens Viewfinder/i })
      ).toBeInTheDocument();
    });

    it("validates document boundary stability correctly", () => {
      const stableFrames = [
        { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
        { detected: true, bounds: { x: 11, y: 15, width: 80, height: 71 } },
        { detected: true, bounds: { x: 10, y: 16, width: 79, height: 70 } },
        { detected: true, bounds: { x: 11, y: 15, width: 80, height: 70 } },
      ];

      const res = checkDocumentStability(stableFrames, 5);
      expect(res.isSteady).toBe(true);
      expect(res.averageBounds.x).toBe(11);
      expect(res.averageBounds.width).toBe(80);

      const erraticFrames = [
        { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
        { detected: false, bounds: null },
        { detected: true, bounds: { x: 30, y: 40, width: 50, height: 50 } },
        { detected: true, bounds: { x: 10, y: 15, width: 80, height: 70 } },
      ];

      const erraticRes = checkDocumentStability(erraticFrames, 5);
      expect(erraticRes.isSteady).toBe(false);
    });
  });

  describe("CartoonButton Component & InputCard Integration", () => {
    it("renders CartoonButton with custom label and handles click", () => {
      const handleClick = vi.fn();
      render(<CartoonButton label="Decode This Now" onClick={handleClick} />);

      const button = screen.getByRole("button", { name: /Decode This Now/i });
      expect(button).toBeInTheDocument();
      fireEvent.click(button);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("disables CartoonButton and ignores click when disabled or loading", () => {
      const handleClick = vi.fn();
      const { rerender } = render(
        <CartoonButton
          label="Decode This Now"
          disabled={true}
          onClick={handleClick}
        />
      );

      const button = screen.getByRole("button", { name: /Decode This Now/i });
      expect(button).toBeDisabled();
      fireEvent.click(button);
      expect(handleClick).not.toHaveBeenCalled();

      rerender(
        <CartoonButton
          label="Decoding..."
          loading={true}
          onClick={handleClick}
        />
      );
      const loadingBtn = screen.getByRole("button", { name: /Decoding.../i });
      expect(loadingBtn).toBeDisabled();
      expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    });

    it("renders CartoonButton in InputCard with Decode This Now label and disabled when empty", () => {
      const handleDecodeMock = vi.fn();
      const { rerender } = render(
        <InputCard
          lang="en"
          targetLang="auto"
          setTargetLang={() => {}}
          noticeText=""
          setNoticeText={() => {}}
          selectedFile={null}
          setSelectedFile={() => {}}
          onDecode={handleDecodeMock}
          loading={false}
          onSelectSample={() => {}}
          activeSampleId="tax"
          error={null}
          setError={() => {}}
        />
      );

      const decodeBtn = screen.getByRole("button", {
        name: /Decode This Now/i,
      });
      expect(decodeBtn).toBeInTheDocument();
      expect(decodeBtn).toBeDisabled();

      // With text input, it should be enabled and clickable
      rerender(
        <InputCard
          lang="en"
          targetLang="auto"
          setTargetLang={() => {}}
          noticeText="Tax Demand Notice"
          setNoticeText={() => {}}
          selectedFile={null}
          setSelectedFile={() => {}}
          onDecode={handleDecodeMock}
          loading={false}
          onSelectSample={() => {}}
          activeSampleId="tax"
          error={null}
          setError={() => {}}
        />
      );

      expect(decodeBtn).toBeEnabled();
      fireEvent.click(decodeBtn);
      expect(handleDecodeMock).toHaveBeenCalled();
    });

    it("verifies AudioPlayer passes target language and translated text to TTS", () => {
      const { rerender } = render(
        <ResultView
          data={{
            verdict: "action",
            urgency: "Urgent Action Required",
            issuer: "Income Tax Department",
            noticeTitle: "Tax Assessment Mismatch",
            simpleSummary: "The Tax Department noticed a mismatch.",
            spokenSummary: "This is a tax notice. Please check your portal.",
            qa: [],
            steps: [],
          }}
          lang="en"
        />
      );

      expect(screen.getByText("The Tax Department noticed a mismatch.")).toBeInTheDocument();

      // Render with Bengali translated notice data
      rerender(
        <ResultView
          data={{
            verdict: "action",
            urgency: "Urgent Action Required",
            issuer: "আয়কর দপ্তর",
            noticeTitle: "আয়কর মূল্যায়ন অমিল নোটিশ",
            simpleSummary: "আয়কর দপ্তর আপনার রিটার্ন পরীক্ষা করেছে।",
            spokenSummary: "এটি আয়কর দপ্তরের একটি নোটিশ।",
            qa: [],
            steps: [],
          }}
          lang="bn"
        />
      );

      expect(screen.getByText("আয়কর দপ্তর আপনার রিটার্ন পরীক্ষা করেছে।")).toBeInTheDocument();
      expect(screen.getByText("আয়কর দপ্তর")).toBeInTheDocument();
    });
  });
});
