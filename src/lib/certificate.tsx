import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Server-only: renders a course certificate as a PNG.
//
// Background: public/certificate-template.png — a copy of
// "public/BB Certificate.png" with the name, sentence and date placeholders
// blanked out. All positions below are in the template's own pixels
// (930 × 524) and scaled by SCALE for a sharper output.

const TEMPLATE_W = 930;
const TEMPLATE_H = 524;
const SCALE = 2;

const INK = "#172200"; // colour of the template's own lettering

// Text areas, measured from the original placeholders (template pixels)
const NAME = { centerX: 465, top: 208.5, maxWidth: 520, fontSize: 52.6 };
const SENTENCE = { centerX: 465, top: 287, width: 520, fontSize: 12.4, lineHeight: 15 };
const DATE = { left: 341, top: 388, fontSize: 15.5 };

let assets: Promise<{ font: Buffer; template: string }> | null = null;

function loadAssets() {
    assets ??= (async () => {
        const [font, template] = await Promise.all([
            readFile(join(process.cwd(), "src/assets/fonts/Spectral-Regular.ttf")),
            readFile(join(process.cwd(), "public/certificate-template.png")),
        ]);
        return { font, template: `data:image/png;base64,${template.toString("base64")}` };
    })();
    return assets;
}

/** Shrinks the name's font so long names still fit between the side shapes. */
function nameFontSize(name: string) {
    // ~0.52em per character is a safe average for Spectral (it measures ~0.45).
    const fitted = NAME.maxWidth / (0.52 * Math.max(name.length, 1));
    return Math.min(NAME.fontSize, fitted);
}

export function formatCompletionDate(date: Date) {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function renderCertificate(opts: {
    name: string;
    courseTitle: string;
    completedAt: Date;
    headers?: Record<string, string>;
}) {
    const { font, template } = await loadAssets();
    const s = (n: number) => n * SCALE;
    const nameSize = nameFontSize(opts.name);

    return new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: INK, fontFamily: "Spectral" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={template} width={s(TEMPLATE_W)} height={s(TEMPLATE_H)} style={{ position: "absolute", top: 0, left: 0 }} alt="" />

                {/* Name — centred on the old "*****User Name*****" line */}
                <div
                    style={{
                        position: "absolute",
                        top: s(NAME.top + (NAME.fontSize - nameSize) * 0.55),
                        left: s(NAME.centerX - NAME.maxWidth / 2),
                        width: s(NAME.maxWidth),
                        display: "flex",
                        justifyContent: "center",
                        fontSize: s(nameSize),
                        lineHeight: 1,
                        whiteSpace: "nowrap",
                    }}
                >
                    {opts.name}
                </div>

                {/* Sentence with the course title — wraps within the old paragraph */}
                <div
                    style={{
                        position: "absolute",
                        top: s(SENTENCE.top),
                        left: s(SENTENCE.centerX - SENTENCE.width / 2),
                        width: s(SENTENCE.width),
                        display: "flex",
                        justifyContent: "center",
                        textAlign: "center",
                        fontSize: s(SENTENCE.fontSize),
                        lineHeight: `${s(SENTENCE.lineHeight)}px`,
                    }}
                >
                    {`For the successful completion of ${opts.courseTitle}, demonstrating an inspiring commitment to environmental stewardship and a dedication to proactive, responsible action.`}
                </div>

                {/* Date — follows the template's "Date of Completion -" */}
                <div
                    style={{
                        position: "absolute",
                        top: s(DATE.top),
                        left: s(DATE.left),
                        fontSize: s(DATE.fontSize),
                        lineHeight: 1,
                        whiteSpace: "nowrap",
                    }}
                >
                    {formatCompletionDate(opts.completedAt)}
                </div>
            </div>
        ),
        {
            width: s(TEMPLATE_W),
            height: s(TEMPLATE_H),
            fonts: [{ name: "Spectral", data: font, weight: 400, style: "normal" }],
            headers: opts.headers,
        }
    );
}
