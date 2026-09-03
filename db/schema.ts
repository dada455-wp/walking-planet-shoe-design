import { index, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const designLibraryEntries = sqliteTable('design_library_entries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  sourceType: text('source_type').notNull().default('manual'),
  status: text('status').notNull().default('active'),
  summary: text('summary').notNull().default(''),
  emotion: text('emotion').notNull().default('[]'),
  palette: text('palette').notNull().default('[]'),
  composition: text('composition').notNull().default(''),
  techniques: text('techniques').notNull().default('[]'),
  cultureElements: text('culture_elements').notNull().default('[]'),
  materialFit: text('material_fit').notNull().default('[]'),
  creativeRisk: real('creative_risk').notNull().default(0.5),
  trendScore: real('trend_score').notNull().default(0),
  sourceUrl: text('source_url'),
  imageKey: text('image_key'),
  observedAt: text('observed_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => [
  index('idx_design_library_category_status').on(table.category, table.status),
  index('idx_design_library_observed_at').on(table.observedAt),
]);

export const libraryMeta = sqliteTable('library_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});
