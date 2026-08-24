import type { ClaudeCall } from "@/shared/api";
import { fmt } from "@/shared/lib";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

/**
 * Куди пішли токени.
 *
 * Головне тут не гроші, а те, з чого вони склались: запис у кеш, читання й
 * скільки ходів модель зробила, щоб дійти до результату. Продовження сесії
 * коштує перезапису всього транскрипту, і видно це саме в колонці «запис».
 */
export function CallsTable({ calls }: { calls: ClaudeCall[] }) {
  const total = calls.reduce(
    (acc, c) => ({
      write: acc.write + c.cache_write,
      read: acc.read + c.cache_read,
      out: acc.out + c.out_tokens,
      cost: acc.cost + c.cost_usd,
    }),
    { write: 0, read: 0, out: 0, cost: 0 },
  );

  return (
    <Table className="font-mono text-xs tabular-nums">
      <TableHeader>
        <TableRow>
          <TableHead>виклик</TableHead>
          <TableHead>модель</TableHead>
          <TableHead className="text-right">ходів</TableHead>
          <TableHead className="text-right">запис</TableHead>
          <TableHead className="text-right">читання</TableHead>
          <TableHead className="text-right">вихід</TableHead>
          <TableHead className="text-right">$</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((call) => (
          <TableRow key={call.id}>
            <TableCell className="font-sans">
              <span className="text-muted-foreground">{call.step_key}</span> {call.label}
            </TableCell>
            <TableCell className="text-muted-foreground">{fmt.shortModel(call.model)}</TableCell>
            <TableCell className="text-right">{call.num_turns}</TableCell>
            <TableCell className="text-right">{fmt.tokens(call.cache_write)}</TableCell>
            <TableCell className="text-muted-foreground text-right">
              {fmt.tokens(call.cache_read)}
            </TableCell>
            <TableCell className="text-muted-foreground text-right">
              {fmt.tokens(call.out_tokens)}
            </TableCell>
            <TableCell className="text-right">{call.cost_usd.toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3} className="font-sans">
            разом за {calls.length} викликів
          </TableCell>
          <TableCell className="text-right">{fmt.tokens(total.write)}</TableCell>
          <TableCell className="text-right">{fmt.tokens(total.read)}</TableCell>
          <TableCell className="text-right">{fmt.tokens(total.out)}</TableCell>
          <TableCell className="text-right">{total.cost.toFixed(2)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
