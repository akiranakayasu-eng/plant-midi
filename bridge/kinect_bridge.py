#!/usr/bin/env python3
"""Capture bridge: reads Azure Kinect DK cameras (pyk4a) and streams point frames to the app over WebSocket.
Run on the Windows PC the cameras are plugged into; the app (on a Mac or anywhere on the LAN) connects to ws://<this PC>:8765.
Wire format: see app/packages/vision-points/src/wire.ts (PCF1). Units: millimetres, +Y up (Kinect's y is flipped here).

  python kinect_bridge.py --list
  python kinect_bridge.py --devices 0,1 --sync master,subordinate     # two cameras with the sync cable (0 = master)
  python kinect_bridge.py --fake                                       # no camera: a moving synthetic cloud (tests the network path)

Nothing is sent anywhere except to clients that connect to this server. / 接続してきたアプリにだけ送ります。
"""
import argparse, struct, threading, time, math
import numpy as np

MAGIC = b"PCF1"

def encode_frame(camera: str, t: float, xyz_mm: np.ndarray, rgb: np.ndarray) -> bytes:
    """xyz_mm: (n,3) float, rgb: (n,3) uint8 -> bytes in the PCF1 wire format."""
    cid = camera.encode("utf-8")[:255]
    n = xyz_mm.shape[0]
    xyz16 = np.clip(np.rint(xyz_mm), -32768, 32767).astype("<i2")
    return b"".join([MAGIC, bytes([len(cid)]), cid, struct.pack("<dI", t, n), xyz16.tobytes(), np.ascontiguousarray(rgb, dtype=np.uint8).tobytes()])

def decode_frame(buf: bytes):
    if len(buf) < 18 or buf[:4] != MAGIC:
        return None
    n = buf[4]; cam = buf[5:5 + n].decode("utf-8"); o = 5 + n
    t, count = struct.unpack_from("<dI", buf, o); o += 12
    if len(buf) != o + count * 9:
        return None
    xyz = np.frombuffer(buf, dtype="<i2", count=count * 3, offset=o).reshape(count, 3).astype(np.float32)
    rgb = np.frombuffer(buf, dtype=np.uint8, count=count * 3, offset=o + count * 6).reshape(count, 3)
    return cam, t, xyz, rgb

class Hub:
    """Connected clients; send() is called from camera threads."""
    def __init__(self): self.clients = set(); self.lock = threading.Lock()
    def add(self, ws): 
        with self.lock: self.clients.add(ws)
    def remove(self, ws):
        with self.lock: self.clients.discard(ws)
    def send(self, data: bytes):
        with self.lock: cs = list(self.clients)
        for c in cs:
            try: c.send(data)
            except Exception: self.remove(c)

def fake_loop(hub: Hub, cam: str, stop: threading.Event, fps=15, n=6000):
    rng = np.random.default_rng(abs(hash(cam)) % 2**32); t0 = time.time()
    while not stop.is_set():
        t = time.time() - t0
        u = rng.uniform(0, 2 * math.pi, n); v = np.arccos(rng.uniform(-1, 1, n))
        c = np.array([600 * math.cos(t * 0.6), 900, 600 * math.sin(t * 0.6)])
        xyz = c + 300 * np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], 1)
        rgb = np.tile(np.array([90, 200, 120], dtype=np.uint8), (n, 1))
        hub.send(encode_frame(cam, t, xyz, rgb)); time.sleep(1 / fps)

def kinect_loop(hub: Hub, device_id: int, sync: str, stop: threading.Event, stride: int, max_mm: int, fps: int):
    from pyk4a import PyK4A, Config, ColorResolution, DepthMode, FPS, WiredSyncMode
    modes = {"standalone": WiredSyncMode.STANDALONE, "master": WiredSyncMode.MASTER, "subordinate": WiredSyncMode.SUBORDINATE}
    k = PyK4A(Config(color_resolution=ColorResolution.RES_720P, depth_mode=DepthMode.NFOV_UNBINNED,
                     camera_fps={30: FPS.FPS_30, 15: FPS.FPS_15, 5: FPS.FPS_5}[fps], synchronized_images_only=True,
                     wired_sync_mode=modes[sync], subordinate_delay_off_master_usec=160 if sync == "subordinate" else 0), device_id=device_id)
    k.start(); cam = f"kinect{device_id}"; t0 = time.time()
    try:
        while not stop.is_set():
            cap = k.get_capture()
            if cap.color is None or cap.transformed_depth_point_cloud is None: continue
            pc = cap.transformed_depth_point_cloud[::stride, ::stride].reshape(-1, 3).astype(np.float32)   # mm, colour-camera space: x right, y down, z forward
            col = cap.color[::stride, ::stride, :3][..., ::-1].reshape(-1, 3)                            # BGRA -> RGB
            keep = (pc[:, 2] > 0) & (pc[:, 2] < max_mm)
            pc = pc[keep]; pc[:, 1] = -pc[:, 1]                                                          # +Y up
            hub.send(encode_frame(cam, time.time() - t0, pc, col[keep]))
    finally:
        k.stop()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list", action="store_true"); ap.add_argument("--fake", action="store_true")
    ap.add_argument("--devices", default="0"); ap.add_argument("--sync", default="standalone", help="comma list per device: standalone|master|subordinate")
    ap.add_argument("--port", type=int, default=8765); ap.add_argument("--stride", type=int, default=4); ap.add_argument("--max-mm", type=int, default=4000)
    ap.add_argument("--fps", type=int, default=15)
    a = ap.parse_args()
    if a.list:
        from pyk4a import connected_device_count
        print("Azure Kinect devices:", connected_device_count()); return
    from websockets.sync.server import serve
    hub = Hub(); stop = threading.Event()
    def handler(ws):
        hub.add(ws)
        try:
            for _ in ws: pass
        finally: hub.remove(ws)
    ids = [int(x) for x in a.devices.split(",")]; syncs = a.sync.split(",") * len(ids) if "," not in a.sync else a.sync.split(",")
    # start subordinates first, the master last (Microsoft's multi-camera sync procedure)
    order = sorted(range(len(ids)), key=lambda i: syncs[i] == "master")
    threads = [threading.Thread(target=fake_loop, args=(hub, f"fake{ids[i]}", stop, a.fps), daemon=True) if a.fake else
               threading.Thread(target=kinect_loop, args=(hub, ids[i], syncs[i], stop, a.stride, a.max_mm, a.fps), daemon=True) for i in order]
    for th in threads: th.start()
    with serve(handler, "0.0.0.0", a.port, max_size=None) as srv:
        print(f"bridge listening on ws://0.0.0.0:{a.port} ({'fake' if a.fake else 'kinect'} devices {ids})", flush=True)
        try: srv.serve_forever()
        except KeyboardInterrupt: stop.set()

if __name__ == "__main__":
    main()
