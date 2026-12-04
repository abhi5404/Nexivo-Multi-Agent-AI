import pptxgen from "pptxgenjs";

const COLORS = {
    accent: "4338CA",
    background: "F8FAFC",
    border: "CBD5E1",
    heading: "111827",
    muted: "64748B",
    text: "1F2937",
    link: "2563EB",
    panel: "F1F5F9",
    white: "FFFFFF",
};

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

const isHttpUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

const addRichText = (slide, value, options) => {
    const runs = parseInlineRuns(value).map((run) => {
        const runOptions = {};
        if (run.bold) {
            runOptions.bold = true;
        }
        if (run.link && isHttpUrl(run.link)) {
            runOptions.color = COLORS.link;
            runOptions.underline = true;
            runOptions.hyperlink = { url: run.link };
        }
        return { text: run.text, options: runOptions };
    });

    slide.addText(runs, {
        fontFace: "Aptos",
        color: COLORS.text,
        margin: 0,
        breakLine: false,
        valign: "mid",
        ...options,
    });
};

const addSlideBorder = (slide, pptx) => {
    slide.addShape(pptx.ShapeType.rect, {
        x: 0.22,
        y: 0.22,
        w: 12.89,
        h: 7.06,
        line: { color: COLORS.border, width: 1 },
        fill: { color: COLORS.white, transparency: 100 },
    });
};

const addCoverSlide = (pptx, title, subtitle) => {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.background };
    addSlideBorder(slide, pptx);

    slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.33,
        h: 0.28,
        line: { color: COLORS.accent, transparency: 100 },
        fill: { color: COLORS.accent },
    });
    slide.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 1.65,
        w: 11.63,
        h: 4.2,
        line: { color: COLORS.border, width: 1 },
        fill: { color: COLORS.white },
    });
    slide.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 1.65,
        w: 0.14,
        h: 4.2,
        line: { color: COLORS.accent, transparency: 100 },
        fill: { color: COLORS.accent },
    });
    slide.addText("PRESENTATION", {
        x: 1.35,
        y: 2.15,
        w: 10.6,
        h: 0.35,
        fontFace: "Aptos",
        fontSize: 12,
        bold: true,
        charSpacing: 2,
        color: COLORS.accent,
        margin: 0,
        align: "center",
    });
    slide.addText(title, {
        x: 1.35,
        y: 2.75,
        w: 10.6,
        h: 1.35,
        fontFace: "Aptos Display",
        fontSize: 32,
        bold: true,
        color: COLORS.heading,
        margin: 0.04,
        align: "center",
        valign: "mid",
        fit: "shrink",
    });

    if (subtitle) {
        slide.addText(subtitle, {
            x: 1.55,
            y: 4.25,
            w: 10.2,
            h: 0.9,
            fontFace: "Aptos",
            fontSize: 17,
            color: COLORS.muted,
            margin: 0.04,
            align: "center",
            valign: "mid",
            fit: "shrink",
        });
    }

    slide.addShape(pptx.ShapeType.rect, {
        x: 5.7,
        y: 5.48,
        w: 1.93,
        h: 0.04,
        line: { color: COLORS.accent, transparency: 100 },
        fill: { color: COLORS.accent },
    });
};

const addSectionSlide = (pptx, section, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.white };
    addSlideBorder(slide, pptx);

    const heading = toText(section?.heading) || `Section ${index + 1}`;
    slide.addShape(pptx.ShapeType.rect, {
        x: 0.7,
        y: 0.58,
        w: 11.93,
        h: 0.78,
        line: { color: COLORS.border, width: 1 },
        fill: { color: COLORS.panel },
    });
    slide.addShape(pptx.ShapeType.rect, {
        x: 0.7,
        y: 0.58,
        w: 0.12,
        h: 0.78,
        line: { color: COLORS.accent, transparency: 100 },
        fill: { color: COLORS.accent },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
        x: 0.98,
        y: 0.76,
        w: 0.55,
        h: 0.38,
        fontFace: "Aptos",
        fontSize: 13,
        bold: true,
        color: COLORS.accent,
        margin: 0,
        align: "center",
        valign: "mid",
    });
    slide.addText(heading, {
        x: 1.7,
        y: 0.7,
        w: 10.55,
        h: 0.52,
        fontFace: "Aptos Display",
        fontSize: 22,
        bold: true,
        color: COLORS.heading,
        margin: 0,
        valign: "mid",
        fit: "shrink",
    });

    const paragraphs = Array.isArray(section?.paragraphs)
        ? section.paragraphs.map(toText).filter(Boolean)
        : [];
    if (paragraphs.length) {
        addRichText(slide, paragraphs.join("\n\n"), {
            x: 0.88,
            y: 1.68,
            w: 11.55,
            h: 0.9,
            fontSize: 15,
            valign: "top",
            breakLine: false,
            fit: "shrink",
        });
    }

    const points = Array.isArray(section?.points)
        ? section.points.map(toText).filter(Boolean)
        : [];
    let pointY = paragraphs.length ? 2.82 : 1.85;
    points.forEach((point) => {
        slide.addShape(pptx.ShapeType.ellipse, {
            x: 0.94,
            y: pointY + 0.15,
            w: 0.11,
            h: 0.11,
            line: { color: COLORS.accent, transparency: 100 },
            fill: { color: COLORS.accent },
        });
        addRichText(slide, point, {
            x: 1.22,
            y: pointY,
            w: 11.15,
            h: 0.55,
            fontSize: 14,
            fit: "shrink",
        });
        pointY += 0.62;
    });

    const links = Array.isArray(section?.links)
        ? section.links.filter((item) => isHttpUrl(toText(item?.url)))
        : [];
    if (links.length) {
        const linksY = Math.max(pointY + 0.06, 5.95);
        slide.addText("RELATED LINKS", {
            x: 0.88,
            y: linksY,
            w: 2.2,
            h: 0.25,
            fontFace: "Aptos",
            fontSize: 9,
            bold: true,
            charSpacing: 1.2,
            color: COLORS.muted,
            margin: 0,
        });

        links.slice(0, 2).forEach((item, linkIndex) => {
            const label = toText(item.label) || toText(item.url);
            slide.addText(label, {
                x: 0.88 + linkIndex * 5.8,
                y: linksY + 0.32,
                w: 5.5,
                h: 0.35,
                fontFace: "Aptos",
                fontSize: 11,
                color: COLORS.link,
                underline: true,
                hyperlink: { url: toText(item.url) },
                margin: 0,
                fit: "shrink",
            });
        });
    }

    slide.addShape(pptx.ShapeType.rect, {
        x: 0.88,
        y: 7.02,
        w: 11.55,
        h: 0.025,
        line: { color: COLORS.border, transparency: 100 },
        fill: { color: COLORS.border },
    });
};

export const generatePpt = async (data) => {
    const title = toText(data?.title) || "Generated presentation";
    const subtitle = toText(data?.subtitle);
    const sections = Array.isArray(data?.sections) ? data.sections : [];
    if (!sections.length) {
        throw new Error("Gemini did not return any presentation sections.");
    }

    const pptx = new pptxgen();
    pptx.layout = "LAYOUT_WIDE";
    pptx.author = "Nexivo";
    pptx.subject = subtitle;
    pptx.title = title;
    pptx.theme = {
        headFontFace: "Aptos Display",
        bodyFontFace: "Aptos",
        lang: "en-US",
    };

    addCoverSlide(pptx, title, subtitle);
    sections.forEach((section, index) => addSectionSlide(pptx, section, index));

    const output = await pptx.write({ outputType: "nodebuffer" });
    return Buffer.from(output);
};

export default generatePpt;