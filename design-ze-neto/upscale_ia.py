"""Super-resolução 4x (Real-ESRGAN x4plus, ONNX) para as fotos do story.
Uso: python3 upscale_ia.py entrada.png saida.png
O modelo (real-esrgan-x4plus-128.onnx, de huggingface.co/latentdivergence/realesrgan-x4plus-onnx)
fica fora do repositório: defina ESRGAN_ONNX com o caminho dele.
Processa em blocos de 128 px com sobreposição; o canal alfa é ampliado com Lanczos."""
import os, sys
import numpy as np
import onnxruntime as ort
from PIL import Image

T, PAD = 128, 12


def upscale4(img):
    sess = ort.InferenceSession(os.environ["ESRGAN_ONNX"], providers=["CPUExecutionProvider"])
    rgba = img.convert("RGBA")
    rgb = np.asarray(rgba.convert("RGB")).astype(np.float32) / 255
    h, w, _ = rgb.shape
    out = np.zeros((h * 4, w * 4, 3), np.float32)
    step = T - 2 * PAD
    for y in range(0, h, step):
        for x in range(0, w, step):
            y0, x0 = max(0, y - PAD), max(0, x - PAD)
            tile = rgb[y0:y0 + T, x0:x0 + T]
            th, tw, _ = tile.shape
            pad = np.pad(tile, ((0, T - th), (0, T - tw), (0, 0)), mode="reflect")
            res = sess.run(None, {"image": pad.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
            # parte útil do bloco (sem a margem de sobreposição)
            uy, ux = y - y0, x - x0
            uh, uw = min(step, h - y), min(step, w - x)
            out[y * 4:(y + uh) * 4, x * 4:(x + uw) * 4] = res[uy * 4:(uy + uh) * 4, ux * 4:(ux + uw) * 4]
    big = Image.fromarray((out.clip(0, 1) * 255 + 0.5).astype(np.uint8))
    big = big.convert("RGBA")
    big.putalpha(rgba.getchannel("A").resize(big.size, Image.LANCZOS))
    return big


if __name__ == "__main__":
    im = Image.open(sys.argv[1])
    upscale4(im).save(sys.argv[2])
    print("ok", sys.argv[2])
