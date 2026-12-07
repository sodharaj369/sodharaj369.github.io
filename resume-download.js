(() => {
  const resumeUrl = new URL("resume.html", document.currentScript.src);
  const libraryUrl = "https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js";
  const libraryIntegrity = "sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3";
  let downloading = false;

  async function getResume() {
    const localResume = document.getElementById("resume-content");
    if (localResume) return localResume;

    const response = await fetch(resumeUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error("Could not load the current résumé");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const resume = page.getElementById("resume-content");
    if (!resume) throw new Error("Résumé content is missing");
    return resume;
  }

  function loadPdfLibrary() {
    if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = libraryUrl;
      script.integrity = libraryIntegrity;
      script.crossOrigin = "anonymous";

      function fail() {
        clearTimeout(timeout);
        script.remove();
        reject(new Error("PDF generator could not be loaded"));
      }

      const timeout = setTimeout(fail, 5000);
      script.onerror = fail;
      script.onload = () => {
        clearTimeout(timeout);
        if (window.jspdf?.jsPDF) resolve(window.jspdf.jsPDF);
        else fail();
      };
      document.head.append(script);
    });
  }

  function saveResume(Pdf, resume, filename) {
    const pdf = new Pdf({ unit: "pt", format: "a4", compress: true });
    const margin = 42;
    const width = pdf.internal.pageSize.getWidth() - 2 * margin;
    const bottom = pdf.internal.pageSize.getHeight() - margin;
    let y = margin;

    function ensureSpace(height) {
      if (y + height <= bottom) return;
      pdf.addPage();
      y = margin;
    }

    function plainText(node) {
      return node.textContent.trim().replace(/\s+/g, " ").replace(/[–—]/g, "-");
    }

    function write(node, { size = 10, bold = false, gap = 4, indent = 0, keep = 0 } = {}) {
      const lineHeight = size + 3;
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      const lines = pdf.splitTextToSize(plainText(node), width - indent);
      if (keep) ensureSpace(lines.length * lineHeight + gap + keep);

      const link = node.firstElementChild;
      lines.forEach((line, index) => {
        ensureSpace(lineHeight);
        y += lineHeight;
        if (indent && index === 0) pdf.circle(margin + 2, y - 3, 1.5, "F");
        pdf.text(line, margin + indent, y);
        if (index === 0 && link?.matches("a[href]") && line.startsWith(plainText(link))) {
          pdf.link(margin + indent, y - size, pdf.getTextWidth(plainText(link)), lineHeight, {
            url: new URL(link.getAttribute("href"), resumeUrl).href,
          });
        }
      });
      y += gap;
    }

    const title = resume.querySelector("h1");
    pdf.setProperties({ title: plainText(title) + " - Resume", author: plainText(title) });
    write(title, { size: 24, bold: true });
    write(resume.querySelector(".resume-role"), { size: 12, bold: true });
    write(resume.querySelector(".resume-location"), { gap: 8 });

    let x = margin;
    for (const link of resume.querySelectorAll(".resume-contact a[href]")) {
      pdf.setFontSize(10);
      const label = plainText(link);
      const linkWidth = pdf.getTextWidth(label);
      if (x + linkWidth > margin + width) {
        x = margin;
        y += 14;
      }
      pdf.setTextColor(23, 73, 170);
      pdf.textWithLink(label, x, y + 10, {
        url: new URL(link.getAttribute("href"), resumeUrl).href,
      });
      x += linkWidth + 16;
    }
    y += 17;
    pdf.setTextColor(24, 36, 55);

    for (const section of resume.querySelectorAll(":scope > section")) {
      y += 8;
      for (const item of section.children) {
        if (item.matches("h2")) write(item, { size: 12, bold: true, keep: 28 });
        if (item.matches("h3")) write(item, { bold: true, keep: 26, gap: 1 });
        if (item.matches("p")) write(item, { gap: 4 });
        if (item.matches("ul")) {
          for (const entry of item.children) write(entry, { indent: 11, gap: 3 });
        }
      }
    }

    pdf.save(filename);
  }

  document.addEventListener("click", async (event) => {
    const link = event.target.closest?.("a[data-resume-download]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (downloading) return;

    downloading = true;
    link.setAttribute("aria-busy", "true");
    try {
      const [Pdf, resume] = await Promise.all([loadPdfLibrary(), getResume()]);
      saveResume(Pdf, resume, link.download);
    } catch {
      const fallback = document.createElement("a");
      fallback.href = link.href;
      fallback.download = link.download;
      fallback.hidden = true;
      document.body.append(fallback);
      fallback.click();
      fallback.remove();
    } finally {
      link.removeAttribute("aria-busy");
      downloading = false;
    }
  });
})();
