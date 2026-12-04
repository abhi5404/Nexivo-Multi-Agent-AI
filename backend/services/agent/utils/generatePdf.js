import PDFDocument from "pdfkit";

const PAGE_MARGIN = 54;
const ACCENT = "#4338CA";
const TEXT_COLOR = "#1F2937";
const MUTED_COLOR = "#64748B";
const LINK_COLOR = "#2563EB";

const toText = (value) => (typeof value === "string" ? value.trim() : "");

const parseInlineRuns = (value) => {
    const text = toText(value);
    const runs = [];
    const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
    let position = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        if (match.index > position) {
            runs.push({ text: text.slice(position, match.index) });
        }

        if (match[1]) {
            runs.push({ text: match[1], bold: true });
        } else {
            runs.push({ text: match[2], link: match[3] });
        }
        position = pattern.lastIndex;
    }

    if (position < text.length) {
        runs.push({ text: text.slice(position) });
    }

    return runs.length ? runs : [{ text }];
};

const drawPageBorder = (doc) => {
    const { width, height } = doc.page;
    doc.save();
    doc.lineWidth(0.7).strokeColor("#CBD5E1");
    doc.rect(28, 28, width - 56, height - 56).stroke();
    doc.restore();
};

const ensureSpace = (doc, height) => {
    if (doc.y + height > doc.page.height - PAGE_MARGIN) {
        doc.addPage();
    }
};

const writeInlineText = (doc, value, { x, width, fontSize = 11, color = TEXT_COLOR }) => {
    const runs = parseInlineRuns(value);

    runs.forEach((run, index) => {
        doc
            .font(run.bold ? "Helvetica-Bold" : "Helvetica")
            .fontSize(fontSize)
            .fillColor(run.link ? LINK_COLOR : color);

        const options = {
            width,
            continued: index < runs.length - 1,
            lineGap: 3,
        };
        if (index === 0) {
            options.x = x;
            options.y = doc.y;
        }
        if (run.link) {
            options.link = run.link;
            options.underline = true;
        }

        doc.text(run.text, options);
    });

    doc.font("Helvetica").fillColor(TEXT_COLOR);
    doc.x = PAGE_MARGIN;
};

const isHttpUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

export const generatePdf = async (data) =>
    new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margins: {
                top: PAGE_MARGIN,
                right: PAGE_MARGIN,
                bottom: PAGE_MARGIN,
                left: PAGE_MARGIN,
            },
            info: { Title: toText(data?.title) || "Generated document" },
        });
        const chunks = [];
        const pageWidth = doc.page.width - PAGE_MARGIN * 2;
        const title = toText(data?.title) || "Generated document";
        const subtitle = toText(data?.subtitle);
        const sections = Array.isArray(data?.sections) ? data.sections : [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);
        doc.on("pageAdded", () => drawPageBorder(doc));
        drawPageBorder(doc);

        doc.font("Helvetica-Bold").fontSize(25);
        const titleHeight = doc.heightOfString(title, { width: pageWidth - 36, align: "center" });
        doc.font("Helvetica").fontSize(12);
        const subtitleHeight = subtitle
            ? doc.heightOfString(subtitle, { width: pageWidth - 36, align: "center" })
            : 0;
        const titleBoxHeight = 34 + titleHeight + (subtitle ? subtitleHeight + 10 : 0);
        const titleBoxY = doc.y;

        doc
            .roundedRect(PAGE_MARGIN, titleBoxY, pageWidth, titleBoxHeight, 8)
            .fillAndStroke("#F8FAFC", "#CBD5E1");
        doc
            .font("Helvetica-Bold")
            .fontSize(25)
            .fillColor("#111827")
            .text(title, PAGE_MARGIN + 18, titleBoxY + 16, {
                width: pageWidth - 36,
                align: "center",
            });

        if (subtitle) {
            doc
                .font("Helvetica")
                .fontSize(12)
                .fillColor(MUTED_COLOR)
                .text(subtitle, PAGE_MARGIN + 18, doc.y + 8, {
                    width: pageWidth - 36,
                    align: "center",
                });
        }
        doc.y = titleBoxY + titleBoxHeight + 20;
        doc.x = PAGE_MARGIN;

        sections.forEach((section) => {
            const heading = toText(section?.heading);
            if (!heading) return;

            doc.font("Helvetica-Bold").fontSize(14);
            const headingHeight = doc.heightOfString(heading, { width: pageWidth - 38 });
            const headingBoxHeight = Math.max(34, headingHeight + 16);
            ensureSpace(doc, headingBoxHeight + 16);

            const headingY = doc.y;
            doc
                .roundedRect(PAGE_MARGIN, headingY, pageWidth, headingBoxHeight, 5)
                .fillAndStroke("#F1F5F9", "#CBD5E1");
            doc
                .rect(PAGE_MARGIN, headingY, 5, headingBoxHeight)
                .fill(ACCENT);
            doc
                .font("Helvetica-Bold")
                .fontSize(14)
                .fillColor(ACCENT)
                .text(heading, PAGE_MARGIN + 16, headingY + 8, {
                    width: pageWidth - 30,
                });
            doc.y = headingY + headingBoxHeight + 9;
            doc.x = PAGE_MARGIN;

            const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
            paragraphs.forEach((paragraph) => {
                if (!toText(paragraph)) return;
                ensureSpace(doc, 28);
                writeInlineText(doc, paragraph, {
                    x: PAGE_MARGIN + 4,
                    width: pageWidth - 8,
                    fontSize: 11,
                });
                doc.y += 8;
            });

            const points = Array.isArray(section.points) ? section.points : [];
            points.forEach((point) => {
                if (!toText(point)) return;
                ensureSpace(doc, 24);
                const bulletX = PAGE_MARGIN + 9;
                const textX = PAGE_MARGIN + 22;
                doc
                    .circle(bulletX, doc.y + 7, 2.2)
                    .fillColor(ACCENT)
                    .fill();
                writeInlineText(doc, point, {
                    x: textX,
                    width: pageWidth - 26,
                    fontSize: 10.5,
                });
                doc.y += 5;
            });

            const links = Array.isArray(section.links) ? section.links : [];
            links.forEach((item) => {
                const label = toText(item?.label);
                const url = toText(item?.url);
                if (!url || !isHttpUrl(url)) return;

                ensureSpace(doc, 24);
                doc
                    .font("Helvetica")
                    .fontSize(10.5)
                    .fillColor(LINK_COLOR)
                    .text(label || url, PAGE_MARGIN + 22, doc.y, {
                        width: pageWidth - 26,
                        link: url,
                        underline: true,
                    });
                doc.y += 4;
                doc.x = PAGE_MARGIN;
            });

            doc.y += 12;
            doc.x = PAGE_MARGIN;
        });

        doc.end();
    });

export default generatePdf;
