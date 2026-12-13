/**
 * d1-shim.mjs — 把 node:sqlite 包成 D1 的最小接口
 * scripts/preview.mjs（内存库）和 scripts/dev-node.mjs（文件库）共用。
 */

export function createD1(sqlite) {
  const wrap = (sql, params) => {
    const statement = {
      bind(...args) {
        params = args;
        return statement;
      },
      async all() {
        const rows = sqlite.prepare(sql).all(...(params ?? []));
        return { results: rows, success: true, meta: {} };
      },
      async first() {
        const rows = sqlite.prepare(sql).all(...(params ?? []));
        return rows.length ? rows[0] : null;
      },
      async run() {
        const info = sqlite.prepare(sql).run(...(params ?? []));
        return {
          success: true,
          meta: { changes: Number(info.changes ?? 0), last_row_id: Number(info.lastInsertRowid ?? 0) },
        };
      },
    };
    return statement;
  };

  return {
    prepare(sql) {
      return wrap(sql, []);
    },
    async batch(statements) {
      return Promise.all(statements.map((s) => s.all()));
    },
  };
}
