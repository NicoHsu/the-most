import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(process.env.DB_PATH || "data/event.db");
const [, , action, arg] = process.argv;
if (action === "list") {
  console.table(
    db
      .prepare(
        "SELECT w.id,label,word,reason,h.id IS NOT NULL AS hidden FROM words w LEFT JOIN hidden h ON h.id=w.id ORDER BY w.id DESC",
      )
      .all(),
  );
} else if (
  ["hide", "restore"].includes(action) &&
  Number.isSafeInteger(Number(arg))
) {
  const result = db
    .prepare(
      action === "hide"
        ? "INSERT OR IGNORE INTO hidden SELECT id FROM words WHERE id=?"
        : "DELETE FROM hidden WHERE id=?",
    )
    .run(Number(arg));
  console.log(result.changes ? "已更新" : "沒有變更");
} else {
  console.log("node manage.js list | hide ID | restore ID");
}
