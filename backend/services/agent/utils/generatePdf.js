import PDFDocument from "pdfkit";

const generatePdf = async (data) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A4", margin: 50, Title: data.title });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        doc.
         .fontSize(20)
         .text(data.title, { align: "center" })
         .fontSize(16)
         .text(data.subtitle, { align: "center" })
         .fillColor("#111827")
            if(data.subtitle) {
                doc.moveDown(2);
            }
        data.sections.forEach((section) => {
            doc
                .fontSize(14)
                .fillColor("#111827")
                .text(section.heading, { underline: true })
                .moveDown(0.5);

                s?.points?.forEach((point) => {
                    doc
                        .fontSize(12)
                        .fillColor("#111827")
                        .text("● " + point)
                        .moveDown(0.5);
                });
            section.content.forEach((paragraph) => {
                doc
                    .fontSize(12)
                    .fillColor("#111827")
                    .text(paragraph);
            });
        });

            
