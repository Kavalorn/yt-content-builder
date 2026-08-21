import type { ClaudeCall } from "@/shared/api";
import { fmt } from "@/shared/lib";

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
    <table className="calls">
      <thead>
        <tr>
          <th>виклик</th>
          <th>модель</th>
          <th className="num">ходів</th>
          <th className="num">запис</th>
          <th className="num">читання</th>
          <th className="num">вихід</th>
          <th className="num">$</th>
        </tr>
      </thead>
      <tbody>
        {calls.map((call) => (
          <tr key={call.id}>
            <td>
              <span className="note">{call.step_key}</span> {call.label}
            </td>
            <td className="note">{fmt.shortModel(call.model)}</td>
            <td className="num">{call.num_turns}</td>
            <td className="num">{fmt.tokens(call.cache_write)}</td>
            <td className="num note">{fmt.tokens(call.cache_read)}</td>
            <td className="num note">{fmt.tokens(call.out_tokens)}</td>
            <td className="num">{call.cost_usd.toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3}>разом за {calls.length} викликів</td>
          <td className="num">{fmt.tokens(total.write)}</td>
          <td className="num">{fmt.tokens(total.read)}</td>
          <td className="num">{fmt.tokens(total.out)}</td>
          <td className="num">{total.cost.toFixed(2)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
