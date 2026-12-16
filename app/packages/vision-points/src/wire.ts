// Wire format between a capture bridge and the app (one binary WebSocket message per frame, little-endian):
//   magic "PCF1" (4) | camera id utf8 length u8 | camera id | t f64 seconds | count u32 | count * (x,y,z int16 millimetres) | count * (r,g,b u8)
// int16 mm covers +-32 m, which is enough for a room; a bridge may subsample to keep the message small.
import type { PointFrame } from "./types";
const MAGIC = [0x50, 0x43, 0x46, 0x31];

export function encodeFrame(f: PointFrame): ArrayBuffer {
  const id = new TextEncoder().encode(f.camera);
  const buf = new ArrayBuffer(4 + 1 + id.length + 8 + 4 + f.count * 6 + f.count * 3), dv = new DataView(buf), u8 = new Uint8Array(buf);
  u8.set(MAGIC, 0); u8[4] = id.length; u8.set(id, 5);
  let o = 5 + id.length; dv.setFloat64(o, f.t, true); o += 8; dv.setUint32(o, f.count, true); o += 4;
  for (let i = 0; i < f.count * 3; i++) { dv.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(f.xyz[i]))), true); o += 2; }
  u8.set(f.rgb.subarray(0, f.count * 3), o);
  return buf;
}

export function decodeFrame(buf: ArrayBuffer): PointFrame | null {
  const u8 = new Uint8Array(buf);
  if (u8.length < 18 || MAGIC.some((m, i) => u8[i] !== m)) return null;
  const dv = new DataView(buf), n = u8[4];
  if (u8.length < 5 + n + 12) return null;
  const camera = new TextDecoder().decode(u8.subarray(5, 5 + n));
  let o = 5 + n; const t = dv.getFloat64(o, true); o += 8; const count = dv.getUint32(o, true); o += 4;
  if (u8.length !== o + count * 9) return null;
  const xyz = new Float32Array(count * 3), rgb = new Uint8Array(count * 3);
  for (let i = 0; i < count * 3; i++) { xyz[i] = dv.getInt16(o, true); o += 2; }
  rgb.set(u8.subarray(o, o + count * 3));
  return { camera, t, count, xyz, rgb };
}

/** Source that listens to a bridge over WebSocket. */
export function createWebSocketSource(id: string, label: string, url: string): import("./types").PointSource {
  let ws: WebSocket | undefined, stopped = false;
  return {
    id, label,
    start(onFrame) {
      stopped = false;
      const open = () => {
        ws = new WebSocket(url); ws.binaryType = "arraybuffer";
        ws.onmessage = (e) => { if (e.data instanceof ArrayBuffer) { const f = decodeFrame(e.data); if (f) onFrame(f); } };
        ws.onclose = () => { if (!stopped) setTimeout(open, 1000); };
      };
      open();
    },
    stop() { stopped = true; ws?.close(); ws = undefined; },
  };
}
