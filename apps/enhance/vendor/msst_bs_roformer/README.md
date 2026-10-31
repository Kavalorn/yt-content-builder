# BS-RoFormer (Music-Source-Separation-Training) — код моделі

`bs_roformer.py` і `attend.py` — без змін із
[ZFTurbo/Music-Source-Separation-Training](https://github.com/ZFTurbo/Music-Source-Separation-Training)
`models/bs_roformer/`, коміт `6fdad13`. Ліцензія — MIT, текст у `LICENSE` поруч.

Потрібні для `dereverb_room` (HF `anvuew/dereverb_room`, ваги — GPL-3.0): модель
тренована саме в цьому репозиторії, і в її конфігу параметри його версії
архітектури (`mlp_expansion_factor`, `skip_connection`), яких немає в пакеті
`BS-RoFormer` з PyPI. Не сабмодулем: репозиторій — десятки моделей і код
тренування, а потрібні два файли. Прогін (шматки з перекриттям) повторено в
`src/enhance_service/models/dereverb.py` за `utils.demix` того ж коміту.
