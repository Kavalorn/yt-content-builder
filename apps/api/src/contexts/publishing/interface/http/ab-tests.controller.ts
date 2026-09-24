import { Controller, Get } from "@nestjs/common";
import { listAbTests } from "../../public-api";

/**
 * A/B-тести всіх відео — історія того, що перемагає на каналі.
 *
 * Лише читання й без мережі: дії над тестом живуть біля задачі, бо саме там
 * людина бачить набір і кнопку «запущено».
 */
@Controller("api/ab-tests")
export class AbTestsController {
  @Get()
  list() {
    return listAbTests();
  }
}
