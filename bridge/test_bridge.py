import numpy as np, struct, subprocess, sys, time, socket
from kinect_bridge import encode_frame, decode_frame

def test_roundtrip():
    xyz = np.array([[1.4, -2.6, 3000], [-32000, 5, 6]], dtype=np.float32); rgb = np.array([[1, 2, 3], [4, 5, 6]], dtype=np.uint8)
    cam, t, x, c = decode_frame(encode_frame("k0", 1.5, xyz, rgb))
    assert cam == "k0" and t == 1.5
    assert x.tolist() == [[1, -3, 3000], [-32000, 5, 6]] and c.tolist() == [[1, 2, 3], [4, 5, 6]]

def test_matches_typescript_layout():
    # same bytes the TypeScript encodeFrame makes for one point: header 4+1+1 ("c"), t f64, count u32, xyz i16*3, rgb u8*3
    b = encode_frame("c", 1.5, np.array([[1, 2, 3]], dtype=np.float32), np.array([[10, 20, 30]], dtype=np.uint8))
    assert b == b"PCF1" + bytes([1]) + b"c" + struct.pack("<dI", 1.5, 1) + struct.pack("<hhh", 1, 2, 3) + bytes([10, 20, 30])

def test_rejects_garbage():
    assert decode_frame(b"xx") is None
    ok = encode_frame("c", 0, np.zeros((1, 3), dtype=np.float32), np.zeros((1, 3), dtype=np.uint8))
    assert decode_frame(ok[:-1]) is None

def test_fake_server_streams():
    from websockets.sync.client import connect
    p = subprocess.Popen([sys.executable, "kinect_bridge.py", "--fake", "--devices", "0,1", "--port", "8791"])
    try:
        for _ in range(50):
            try: socket.create_connection(("127.0.0.1", 8791), 0.2).close(); break
            except OSError: time.sleep(0.2)
        with connect("ws://127.0.0.1:8791") as ws:
            cams = set()
            for _ in range(8):
                cam, t, xyz, rgb = decode_frame(ws.recv(timeout=5)); cams.add(cam); assert xyz.shape[0] == rgb.shape[0] > 0
            assert cams == {"fake0", "fake1"}
    finally: p.terminate()
