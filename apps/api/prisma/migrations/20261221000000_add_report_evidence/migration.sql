CREATE TABLE "report_evidence" (
    "id" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "reportId" TEXT,
    "bytes" BYTEA NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_evidence_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "report_evidence_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "report_evidence_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "report_evidence_reportId_createdAt_idx" ON "report_evidence"("reportId", "createdAt");
