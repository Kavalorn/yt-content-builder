import { Injectable } from "@nestjs/common";
import { ChoreQueue, type Chore } from "../../../library/public-api";
import { JobQueue } from "../../application/queue/job-queue.service";

@Injectable()
export class ProductionChoreQueue extends ChoreQueue {
  constructor(private readonly queue: JobQueue) {
    super();
  }

  slot(id: string): { place: number } | null {
    return this.queue.choreSlot(id);
  }

  inFlight(id: string): boolean {
    return this.queue.choreInFlight(id);
  }

  enqueue(chore: Chore): void {
    this.queue.enqueueChore(chore);
  }

  cancel(id: string): boolean {
    return this.queue.cancelChore(id);
  }
}
