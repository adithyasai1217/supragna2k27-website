import PageMetadata from '../../site/PageMetadata';
import { useEffect, useRef, useState } from 'react';
import PageShell from '../../site/PageShell';
import galleryItemList from './galleryItemList';
import '../inner.css';

const sized = (src: string, w: number) => src.replace('/gallery/', '/gallery/responsive/').replace('.webp', `-${w}.webp`);

export default function Gallery() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const n = galleryItemList.length;
  const step = (d: number) => setI(x => (x + d + n) % n);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!dlg.current?.open) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <PageShell kanji="写" eyebrow="Gallery" title={<>Moments <span className="gold">from the festival</span></>}>
      <PageMetadata><title>Gallery | SUPRAGNA 2K27</title></PageMetadata>
      <section className="sp-section ga">
        <div className="wrap">
          <ul className="ga-grid">
            {galleryItemList.map((g, k) => (
              <li key={g.src}>
                <button className="ga-item" onClick={() => { setI(k); dlg.current?.showModal(); }} aria-label={`Open image ${k + 1} of ${n}`}>
                  <img src={sized(g.src, 800)} srcSet={`${sized(g.src, 400)} 400w, ${sized(g.src, 800)} 800w`} sizes="(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 30vw"
                    alt="" loading={k < 6 ? 'eager' : 'lazy'} decoding="async" style={g.modifiers} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <dialog ref={dlg} className="ga-box" onClick={e => { if (e.target === dlg.current) dlg.current.close(); }}>
        <img src={galleryItemList[i].src} alt={`Gallery image ${i + 1} of ${n}`} />
        <div className="ga-bar">
          <button className="btn ghost" onClick={() => step(-1)} aria-label="Previous image">←</button>
          <span className="fineprint">{i + 1} / {n}</span>
          <button className="btn ghost" onClick={() => step(1)} aria-label="Next image">→</button>
          <button className="btn" onClick={() => dlg.current?.close()}>Close</button>
        </div>
      </dialog>
    </PageShell>
  );
}
