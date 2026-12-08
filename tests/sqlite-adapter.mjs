export function adapter(database) {
  return {
    execAsync: async (sql) => database.exec(sql),
    getFirstAsync: async (sql, ...params) => database.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql, ...params) => database.prepare(sql).all(...params),
    async withTransactionAsync(callback) { await this.withExclusiveTransactionAsync(callback); },
    runAsync: async (sql, ...params) => database.prepare(sql).run(...params),
    async withExclusiveTransactionAsync(callback) {
      database.exec('BEGIN EXCLUSIVE');
      try {
        await callback(this);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
