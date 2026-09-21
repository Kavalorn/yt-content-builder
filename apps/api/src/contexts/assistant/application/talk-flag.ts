import { settingsService } from "../../settings/public-api";

/**
 * Чи писати в журнал те, що модель проговорює по ходу.
 *
 * Читається на кожній репліці, а не один раз на старті виклику: крок іде
 * годину, і вмикають це саме тоді, коли починають підозрювати, що модель пішла
 * не туди.
 */
export const talkOn = (): boolean => settingsService.flag("logTalk");

export const setTalk = (on: boolean) => settingsService.setFlag("logTalk", on);
