import PageMetadata from '../../site/PageMetadata';
import PageShell from '../../site/PageShell';
import pdfFile from '../../assets/Supragna2K27_Brochure.pdf';
import '../inner.css';

export default function Brochure() {
  return (
    <PageShell kanji="冊" eyebrow="Brochure" title={<>The festival <span className="gold">brochure</span></>}
      lede="Every event, school and detail in one PDF.">
      <PageMetadata><title>Brochure | SUPRAGNA 2K27</title></PageMetadata>
      <section className="sp-section br">
        <div className="wrap">
          <div className="br-actions">
            <a className="btn" href={pdfFile} download="SUPRAGNA2K27_Brochure.pdf">Download the PDF</a>
            <a className="btn ghost" href={pdfFile} target="_blank" rel="noreferrer">Open in a new tab</a>
          </div>
          <div className="frame br-frame">
            <iframe src={`${pdfFile}#toolbar=0`} title="SUPRAGNA 2K27 brochure" loading="lazy" />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
