import { Controller, Get } from "@nestjs/common";
import { AbTestService } from "../../application/ab-tests/ab-test.service";

/** Історія A/B-тестів каналу; дії над тестом живуть біля задачі. */
@Controller("api/ab-tests")
export class AbTestsController {
  constructor(private readonly tests: AbTestService) {}

  @Get()
  list() {
    return this.tests.list();
  }
}
