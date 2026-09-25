import { Global, Module } from "@nestjs/common";
import { db } from "./connection";

export type Database = typeof db;

/** Токен з'єднання Drizzle для впровадження в репозиторії. */
export const DATABASE = Symbol("DATABASE");

@Global()
@Module({
  providers: [{ provide: DATABASE, useValue: db }],
  exports: [DATABASE],
})
export class DatabaseModule {}
