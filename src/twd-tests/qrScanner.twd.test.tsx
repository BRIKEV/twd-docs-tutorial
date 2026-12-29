import { describe, it, beforeEach } from "twd-js/runner";
import { twd, expect, screenDom, userEvent } from "twd-js";

interface ScannerProps {
  onScan: (detectedCodes: Array<{ rawValue: string }>) => void;
}

// Stands in for the camera: it gets the props of the real scanner, so each
// button reports a code exactly as the library does.
const FakeScanner = ({ onScan }: ScannerProps) => (
  <div className="flex flex-wrap justify-center gap-3 rounded-md border border-dashed border-brand p-8">
    <button className="rounded-md border px-3 py-2" onClick={() => onScan([{ rawValue: "1234567890" }])}>
      QR code scanned mocked
    </button>
    <button className="rounded-md border px-3 py-2" onClick={() => onScan([{ rawValue: "https://twd.dev" }])}>
      Scan another code
    </button>
  </div>
);

describe("QR Scanner Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
    // Always before the visit: the page reads the mock when it renders
    twd.mockComponent("qrScanner", FakeScanner);
  });

  it("should display the QR scanner page", async () => {
    await twd.visit("/qr-scanner");
    twd.should(await screenDom.findByText("QR Code Scanner"), "be.visible");
    twd.should(await screenDom.findByText("Scan QR Code"), "be.visible");
    twd.should(await screenDom.findByText("No codes detected yet"), "be.visible");

    await userEvent.click(await screenDom.findByText("QR code scanned mocked"));

    twd.should(await screenDom.findByText("1 code(s) detected"), "be.visible");
    twd.should(await screenDom.findByText("1234567890"), "be.visible");
  });

  it("should list each code once and clear the list", async () => {
    await twd.visit("/qr-scanner");
    const scan = await screenDom.findByRole("button", { name: "QR code scanned mocked" });
    await userEvent.click(scan);
    await userEvent.click(scan);
    await userEvent.click(await screenDom.findByRole("button", { name: "Scan another code" }));

    twd.should(await screenDom.findByText("2 code(s) detected"), "be.visible");
    expect(await screenDom.findAllByText(/^Code #/)).to.have.length(2);

    await userEvent.click(await screenDom.findByRole("button", { name: "Clear all" }));
    twd.should(await screenDom.findByText("No codes detected yet"), "be.visible");
  });
});
