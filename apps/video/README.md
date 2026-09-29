# video

Remotion-композиції всіх каналів. Аппа одна, а канали в ній розведені: у кожного
своя тека `channels/<ім'я>` зі своїми композиціями, компонентами, `public/`,
ассетами, рендерами й конституцією (`CLAUDE.md`). Спільні лише залежності й конфіг
Remotion у корені.

```
package.json, node_modules/     залежності — одні на всі канали
remotion.config.ts              rspack, Tailwind, таймаути
eslint.config.mjs, tsconfig.json
channels/
  devlogic/                     src/ (index.ts, Root.tsx, shared/, <slug>/), public/,
                                base_assets/, out/, CLAUDE.md, ycb.json, tsconfig.json
  <канал>/                      заводиться сама, щойно канал підключили
```

Теку нового каналу оркестратор заводить з каркаса `apps/api/templates/video-channel`
порожньою — без компонентів і стилю інших каналів. Стиль складає перше відео.

Remotion кличеться з кореня, канал — це його точка входу і його `public/`:

```console
npm ci                                                        # залежності
npx remotion studio channels/devlogic/src/index.ts --public-dir=channels/devlogic/public
cd channels/devlogic && npx eslint src && npx tsc             # те саме, що ганяє крок сцен
```
