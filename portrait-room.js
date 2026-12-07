/* Optional link-only material. A page opened without a key never requests it. */
(() => {
  const token = new URLSearchParams(location.hash.slice(1)).get('portrait');
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || !globalThis.crypto?.subtle) return;
  const raw = Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
  const unlocked = (async () => {
    const response = await fetch('assets/frame-pack.bin', {referrerPolicy: 'no-referrer', redirect: 'error'});
    if (!response.ok) throw Error('Frame unavailable');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length < 29 || bytes.length > 524288) throw Error('Invalid frame pack');
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const data = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.slice(0,12)}, key, bytes.slice(12));
    const view = new DataView(data);
    let start = 12;
    const images = [];
    for (const [i, type] of ['image/jpeg', 'image/webp', 'image/webp'].entries()) {
      const length = view.getUint32(i * 4);
      if (!length || start + length > data.byteLength) throw Error('Invalid frame image');
      images.push(new Blob([data.slice(start, start + length)], {type}));
      start += length;
    }
    if (start !== data.byteLength) throw Error('Invalid frame tail');
    return images;
  })().catch(() => null);
  window.BirthdayPortrait = {
    async load(index) {
      const blobs = await unlocked;
      if (!blobs?.[index]) return null;
      const url = URL.createObjectURL(blobs[index]);
      try {
        const img = new Image();
        await new Promise((resolve, reject) => {img.onload=resolve;img.onerror=reject;img.src=url;});
        return img;
      } catch {
        return null;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  };
})();
