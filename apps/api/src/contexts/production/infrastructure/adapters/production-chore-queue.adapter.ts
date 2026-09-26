import { Injectable } from "@nestjs/common";
import { ChoreQueue, type Chore } from "../../../library/public-api";
import { cancelChore, choreInFlight, choreSlot, enqueueChore } from "../../application/queue";

@Injectable()
export class ProductionChoreQueue extends ChoreQueue {
  slot(id: string): { place: number } | null {
    return choreSlot(id);
  }

  inFlight(id: string): boolean {
    return choreInFlight(id);
  }

  enqueue(chore: Chore): void {
    enqueueChore(chore);
  }

  cancel(id: string): boolean {
    return cancelChore(id);
  }
}
