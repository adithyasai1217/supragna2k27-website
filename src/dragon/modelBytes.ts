/** Static same-origin asset only. This lightweight module must not import Three.js. */
let pending: Promise<ArrayBuffer> | undefined;
export function preloadDragonBytes() {
  return pending ??= new Promise<ArrayBuffer>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', `${import.meta.env.BASE_URL}models/red-chinese-dragon.glb?v=face-6`);
    request.responseType = 'arraybuffer';
    request.timeout = 180000;
    request.onload = () => request.status >= 200 && request.status < 300 && request.response instanceof ArrayBuffer
      ? resolve(request.response) : reject(new Error(`Dragon asset HTTP ${request.status}`));
    request.onerror = () => reject(new Error('Dragon asset network failure'));
    request.ontimeout = () => reject(new Error('Dragon asset timeout'));
    request.send();
  }).catch(error => { pending = undefined; throw error; });
}
