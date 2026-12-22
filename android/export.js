// The web UI downloads Blob URLs. Keep the Blob alive while the Android picker is open.
(() => {
  const click = HTMLAnchorElement.prototype.click;
  let channel, file, offset;
  window.addEventListener('message', event => {
    if (event.data !== 'cloudchess-export' || !event.ports[0]) return;
    channel = event.ports[0];
    channel.onmessage = async ({ data }) => {
      if (data !== 'next') { file = null; return; }
      try {
        const blob = await file;
        if (offset >= blob.size) { channel.postMessage('done'); return; }
        const part = new Uint8Array(await blob.slice(offset, offset + 49152).arrayBuffer());
        offset += part.length;
        channel.postMessage('data:' + btoa(String.fromCharCode(...part)));
      } catch { channel.postMessage('cancel'); }
    };
  });
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || this.protocol !== 'blob:') return click.call(this);
    if (!channel || file) return;
    file = fetch(this.href).then(res => res.blob());
    offset = 0;
    channel.postMessage('save:' + this.download.replace(/[^a-zA-Z0-9_.-]/g, '-').slice(-150));
  };
})();
