# মুনশি — ফোনে গতি পরীক্ষা (Munshi speed test)

হিসাব (Hishab) অ্যাপের সহকারী **মুনশি**-র নতুন অফলাইন মডেলের ফোনে গতি মাপার পরীক্ষামূলক পেজ।

A phone speed-test page for the new offline Munshi assistant model of the Hishab
personal accounting app. Open the GitHub Pages site on a phone, download the
model (~91 MB, cached after first load), and run the built-in sentences to
measure per-sentence latency (WebGPU if available, otherwise WASM).

- Model: fine-tuned, vocabulary-pruned, GPTQ INT4-quantized derivative of
  Google's FunctionGemma-270M (Gemma family), exported to ONNX with KV cache.
  Use is subject to the Gemma Terms of Use.
- The model was trained only on synthetic example sentences. This repository
  contains **no personal data** — no diary entries, no accounting ledger.
- This is a test page only, not the Hishab app.
