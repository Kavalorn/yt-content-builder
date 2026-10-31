# MossFormer2_SE_48K — код моделі

Файли `*.py` — без змін із
[ClearerVoice-Studio](https://github.com/modelscope/ClearerVoice-Studio)
`clearvoice/clearvoice/models/mossformer2_se/`, коміт `6b3774d` (2025-08-14).
Ліцензія — Apache-2.0, текст у `LICENSE` поруч.

Не сабмодулем, як UniPASE: репозиторій важить ~290 МБ (демо-відео, семпли,
код тренування), а моделі потрібні ці шість файлів. Прогін (ознаки, маска,
склейка вікон) повторено в `src/enhance_service/models/mossformer2.py` за
`clearvoice/utils/decode.py` того ж коміту; ваги — HF `alibabasglab/MossFormer2_SE_48K`.
