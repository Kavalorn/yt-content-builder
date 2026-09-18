"""YouTube thumbnail generation with Krea 2 Turbo.

Drop this file into any project.

    from krea_thumbs import ThumbMaker

    tm = ThumbMaker(out="thumbnails")
    tm("a glowing PCIe card, dark background", seed=0)
    tm("same prompt, different noise", seed=1)     # reuses the loaded model

CLI:

    python krea_thumbs.py "your prompt" --seeds 0 1 2

Notes:
  * The model loads once (~90 s). The FIRST render is slow (~8 min) while weights page
    in; every render after that is ~45 s. So keep one ThumbMaker alive and generate in
    batches - do not spawn a new process per image.
  * Turbo is guidance-distilled: steps=8, guidance_scale=0.0 are fixed. `negative_prompt`
    is ignored in this mode.
  * The model cannot see reference images - it is text-to-image only. Naming files in the
    prompt does nothing.
  * Requires the gated weights: accept the license at huggingface.co/krea/Krea-2-Turbo.
"""

from __future__ import annotations

import inspect
import pathlib

import torch

MODEL = "krea/Krea-2-Turbo"
NF4 = dict(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_use_double_quant=True,
    bnb_4bit_compute_dtype=torch.bfloat16,
)


class ThumbMaker:
    """Lazy-loading Krea 2 Turbo thumbnail generator."""

    def __init__(self, out="thumbnails", size=(1280, 720), model=MODEL, quantize=True):
        self.out = pathlib.Path(out)
        self.width, self.height = size
        self.model = model
        self.quantize = quantize  # False needs ~34 GiB VRAM
        self.pipe = None

    def load(self):
        if self.pipe is not None:
            return self.pipe

        from diffusers import (
            Krea2Pipeline, Krea2Transformer2DModel, AutoencoderKLQwenImage,
            BitsAndBytesConfig as DBnB,
        )

        m, kw = self.model, {}
        if self.quantize:
            from transformers import Qwen3VLModel, BitsAndBytesConfig as TBnB
            kw = dict(
                transformer=Krea2Transformer2DModel.from_pretrained(
                    m, subfolder="transformer",
                    quantization_config=DBnB(**NF4), dtype=torch.bfloat16),
                text_encoder=Qwen3VLModel.from_pretrained(
                    m, subfolder="text_encoder",
                    quantization_config=TBnB(**NF4), dtype=torch.bfloat16),
                vae=AutoencoderKLQwenImage.from_pretrained(
                    m, subfolder="vae", dtype=torch.bfloat16),
            )

        self.pipe = Krea2Pipeline.from_pretrained(m, dtype=torch.bfloat16, **kw)

        # Model offload, NOT sequential: sequential offload is incompatible with
        # bitsandbytes 4-bit weights and dies with
        # "NotImplementedError: Cannot copy out of meta tensor" on the first forward.
        self.pipe.enable_model_cpu_offload()
        self.pipe.vae.enable_tiling()
        return self.pipe

    def __call__(self, prompt, seed=0, name=None, width=None, height=None, steps=8,
                 on_step=None):
        """Generate one thumbnail, save it under `out`, and return the PIL image.

        `on_step(step)` is called after every denoising step, if the pipeline supports
        `callback_on_step_end`; raising from it aborts the render.
        """
        pipe = self.load()
        kw = {}
        if on_step is not None and "callback_on_step_end" in inspect.signature(pipe.__call__).parameters:
            def _cb(_pipe, step, _t, tensors):
                on_step(step)
                return tensors
            kw["callback_on_step_end"] = _cb
        img = pipe(
            prompt,
            width=width or self.width,
            height=height or self.height,
            num_inference_steps=steps,
            guidance_scale=0.0,
            generator=torch.Generator("cpu").manual_seed(int(seed)),
            **kw,
        ).images[0]

        self.out.mkdir(parents=True, exist_ok=True)
        path = self.out / f"{name or 'thumb'}_{seed}.png"
        img.save(path)
        print(path)
        return img

    def batch(self, prompt, seeds=(0,), name=None, **kw):
        """Generate several seeds of one prompt in a single process (much faster)."""
        return [self(prompt, seed=s, name=name, **kw) for s in seeds]


if __name__ == "__main__":
    import argparse

    ap = argparse.ArgumentParser(description="Generate YouTube thumbnails with Krea 2 Turbo.")
    ap.add_argument("prompt")
    ap.add_argument("--seeds", type=int, nargs="+", default=[0])
    ap.add_argument("--out", default="thumbnails")
    ap.add_argument("--name", default="thumb")
    ap.add_argument("--width", type=int, default=1280)
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--steps", type=int, default=8)
    ap.add_argument("--bf16", action="store_true", help="no quantization (needs ~34 GiB VRAM)")
    a = ap.parse_args()

    ThumbMaker(out=a.out, size=(a.width, a.height), quantize=not a.bf16).batch(
        a.prompt, seeds=a.seeds, name=a.name, steps=a.steps
    )
