/** Фон не вмикається, коли сервер підняли заради знімків договору чи тестів. */
export const WORKERS_ON = process.env.YCB_NO_WORKERS !== "1";
