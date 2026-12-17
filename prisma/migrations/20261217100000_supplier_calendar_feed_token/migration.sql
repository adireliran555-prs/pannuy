-- Secret token of the supplier's outgoing meetings feed (iPhone / Outlook subscribe to it).
ALTER TABLE "Supplier" ADD COLUMN IF NOT EXISTS "calendarFeedToken" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Supplier_calendarFeedToken_key" ON "Supplier"("calendarFeedToken");
