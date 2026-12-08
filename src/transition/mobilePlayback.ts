import { bounded } from '../runtime/loading';
import portrait from '../../public/images/transition/portrait.json';
import landscape from '../../public/images/transition/landscape.json';

export const phoneTransition = () => window.innerWidth <= 760 || (window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) <= 760);
let desired = '';
const cache = new Map<string, Promise<{ image: HTMLImageElement; fireImage: HTMLImageElement }>>();
export function prepareMobileTransition(name: 'landscape' | 'portrait' = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait') {
  desired = name;
  if (!cache.has(name)) {
    const image = new Image(), fireImage = new Image();
    image.src = `${import.meta.env.BASE_URL}images/transition/${name}.webp`;
    fireImage.src = `${import.meta.env.BASE_URL}images/transition/${name}-fire.webp`;
    cache.set(name, bounded(Promise.all([image.decode(), fireImage.decode()]), 5000).then(() => {
      // Force first-use raster work during idle preloading, before the visible flight.
      const warm = document.createElement('canvas'); warm.width = warm.height = 2;
      const context = warm.getContext('2d');
      context?.drawImage(image, 0, 0, 2, 2);
      context?.getImageData(0, 0, 1, 1);
      context?.drawImage(fireImage, 0, 0, 2, 2);
      context?.getImageData(0, 0, 1, 1);
      if (desired === name) for (const key of cache.keys()) if (key !== name) cache.delete(key);
      return { image, fireImage };
    }).catch(error => { cache.delete(name); throw error; }));
  }
  return cache.get(name)!.then(images => ({ ...images, sheet: name === 'portrait' ? portrait : landscape }));
}
export function playbackFrame(progress: number, count: number) {
  return Math.min(count - 1, Math.max(0, Math.floor(progress * (count - 1))));
}
