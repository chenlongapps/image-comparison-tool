# Demo samples

The “Try a sample” button on the empty canvas loads these two files:

| File | What it is |
| --- | --- |
| `original.jpg` | 1600 × 1000 photograph, JPEG at high quality (287 KB) |
| `recompressed.jpg` | The same pixels re-encoded at very low JPEG quality (113 KB) |

Both files have identical geometry, so when you pan or zoom the two panels the only
difference you see comes from compression — visible in the sky gradient and in the
gravel and crowd detail.

Photo: Unsplash (distributed through Picsum Photos, id 1015), used under the
[Unsplash License](https://unsplash.com/license). The low-quality variant was produced
locally with `sips -s format jpeg -s formatOptions 12`.
