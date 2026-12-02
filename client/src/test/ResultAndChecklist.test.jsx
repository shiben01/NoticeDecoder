import React from "react";
import { it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Checklist from "../components/Checklist";
import ResultView from "../components/ResultView";

const MOCK_STEPS = [
  { title: "Download AIS", detail: "Check portal" },
  { title: "Verify Bank Passbook", detail: "Check entries" },
  { title: "Submit Response", detail: "Agree or disagree" },
];

it("renders checklist counter and updates on toggle", () => {
  render(
    <Checklist
      steps={MOCK_STEPS}
      deadline="2026-12-31"
      documentsNeeded={["PAN Card"]}
      onOpenVerification={() => {}}
      lang="en"
      noticeTitle="Tax Notice"
    />
  );
  expect(screen.getByText(/0 of 3 Completed/i)).toBeInTheDocument();
  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[0]);
  expect(screen.getByText(/1 of 3 Completed/i)).toBeInTheDocument();
  fireEvent.click(checkboxes[1]);
  expect(screen.getByText(/2 of 3 Completed/i)).toBeInTheDocument();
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
      noticeTitle="Certificate"
    />
  );
  expect(screen.getAllByText(/No Action Required/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/No Deadline Applicable/i)).toBeInTheDocument();
  expect(screen.queryByText(/Set Calendar Alert/i)).not.toBeInTheDocument();
});

it("displays calm green badge on benign certificate inside ResultView", () => {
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
    simpleSummary: "Paragraph 1.\n\nParagraph 2.",
    qa: [],
    originalClause: "Cleared.",
    plainMeaning: "Zero dues.",
    steps: [],
    documentsNeeded: ["Portfolio Copy"],
    spokenSummary: "Internship certificate.",
  };
  render(
    <ResultView data={mockData} lang="en" isSampleResult={true} onOpenVerification={() => {}} />
  );
  expect(screen.getByText(/No Action Required — Keep for Records/i)).toBeInTheDocument();
  expect(screen.getAllByText(/Example notice/i).length).toBeGreaterThanOrEqual(1);
  expect(screen.queryByText(/15 Days/i)).not.toBeInTheDocument();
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
  expect(screen.getByText(/ইউপিআই \(UPI\)-র মাধ্যমে কোনো টাকা পাঠাবেন না/i)).toBeInTheDocument();
  rerender(<ResultView data={scamData} lang="hi" onOpenVerification={() => {}} />);
  expect(screen.getByText(/यूपीआई \(UPI\) के माध्यम से कोई पैसा न भेजें/i)).toBeInTheDocument();
});

it("renders RequiredDocumentsCard checkboxes and priority badges", () => {
  const hospitalData = {
    verdict: "action",
    urgency: "Action Recommended",
    issuer: "Apollo Hospitals",
    noticeTitle: "Patient Discharge Summary & Bill Clearance Notice",
    simpleSummary: "Discharge notice.",
    requiredDocuments: [
      {
        documentName: "Hospital Admission Slip & Patient ID",
        reason: "Match IP number.",
        priority: "Mandatory",
      },
      {
        documentName: "Itemized Final Bill & Payment Receipts",
        reason: "Verify charges.",
        priority: "Mandatory",
      },
      {
        documentName: "Health Insurance / TPA Card",
        reason: "Cashless claim.",
        priority: "If Applicable",
      },
    ],
    qa: [],
    steps: [],
    spokenSummary: "Discharge notice.",
  };
  render(<ResultView data={hospitalData} lang="en" onOpenVerification={() => {}} />);
  expect(screen.getByText(/0 \/ 3 documents ready/i)).toBeInTheDocument();
  expect(screen.getAllByText("Mandatory").length).toBe(2);
  expect(screen.getByText("If Applicable")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  expect(screen.getByText(/1 \/ 3 documents ready/i)).toBeInTheDocument();
});

it("renders ScamReportingCard with 1930 helpline and cybercrime.gov.in link", () => {
  const scamData = {
    verdict: "scam",
    urgency: "Urgent Action Required",
    issuer: "Cyber Crime Cell",
    noticeTitle: "Urgent Account Freeze",
    redFlags: ["Fake UPI id"],
    simpleSummary: "Fraud notice.",
    scamReporting: {
      isScam: true,
      scamCategory: "Cybercrime / Online Financial Fraud",
      helplineName: "National Cyber Crime Helpline (Govt. of India)",
      helplineNumber: "1930",
      portalName: "National Cyber Crime Reporting Portal",
      portalUrl: "https://cybercrime.gov.in",
      reportingSteps: ["Take screenshots of notice", "Note down sender number"],
    },
    qa: [],
    steps: [],
    spokenSummary: "Scam alert.",
  };
  render(<ResultView data={scamData} lang="en" onOpenVerification={() => {}} />);
  expect(screen.getByRole("link", { name: /Call Helpline/i })).toHaveAttribute("href", "tel:1930");
  const portalBtn = screen.getByRole("link", {
    name: /Register Official Complaint/i,
  });
  expect(portalBtn).toHaveAttribute("href", "https://cybercrime.gov.in");
  expect(portalBtn).toHaveAttribute("target", "_blank");
  expect(screen.getByText("Take screenshots of notice")).toBeInTheDocument();
});
