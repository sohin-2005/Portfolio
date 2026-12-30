/* ============================================================
   zip-builder.js — tiny zero-dependency ZIP archive builder

   Creates a standard PKZIP archive (method 0 / STORE) with
   valid CRC-32 checksums and UTF-8 filenames so the user can
   download a ready-to-host portfolio .zip directly in the
   browser without any third-party library or server.
   ============================================================ */

(function () {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  const encoder = new TextEncoder();

  function toBytes(data) {
    if (data instanceof Uint8Array) return data;
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    return encoder.encode(String(data));
  }

  function dosDateTime(date) {
    const d = date || new Date();
    const time = ((d.getHours() & 0x1f) << 11) |
                 ((d.getMinutes() & 0x3f) << 5) |
                 ((d.getSeconds() >> 1) & 0x1f);
    const dosDate = (((Math.max(d.getFullYear(), 1980) - 1980) & 0x7f) << 9) |
                    (((d.getMonth() + 1) & 0x0f) << 5) |
                    (d.getDate() & 0x1f);
    return { time: time, date: dosDate };
  }

  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = dosDateTime(new Date());

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const nameBytes = encoder.encode(entry.name);
      const dataBytes = toBytes(entry.data);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      /* Local file header (30 bytes + filename) */
      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); /* UTF-8 flag */
      lv.setUint16(8, 0, true);      /* STORE */
      lv.setUint16(10, now.time, true);
      lv.setUint16(12, now.date, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localParts.push(local, dataBytes);

      /* Central directory header (46 bytes + filename) */
      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, now.time, true);
      cv.setUint16(14, now.date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);

      centralParts.push(central);
      offset += local.length + dataBytes.length;
    }

    let centralSize = 0;
    for (let i = 0; i < centralParts.length; i++) centralSize += centralParts[i].length;

    /* End of central directory (22 bytes) */
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, [eocd]), { type: 'application/zip' });
  }

  window.__zipBuilder = { build: buildZip };
})();
